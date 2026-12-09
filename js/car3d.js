/**
 * VELORÉ — real-time 3D hero car (Three.js, ES module).
 * Renders the concept car into #hero-car-canvas and exposes window.VELORE.car3d:
 *   update({ door, cam })  door 0..1 = closed..open, cam 0..1+ = side view..cabin push-in (>1 keeps drifting)
 *   detailShots            Promise<string[]> of 4 dark studio renders (object URLs) for the "Detail points" scene
 *   renderStill(view, overrides)  Promise<string> JPEG object URL (car in a dark studio) of the "exterior" or "interior" view with
 *                          material overrides ({ "Paint 1 Carmine": { color: 0x... } }); used by js/configurator.js
 * hero.js drives it through window.VELORE.heroState, so it works whether this loads before or after hero.js.
 *
 * Model: "CarConcept" by Eric Chadwick (Darmstadt Graphics Group), from a CC0 model by Unity Fan,
 * CC BY 4.0, Khronos glTF-Sample-Assets. Credit kept in README.md and the footer.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";

const MODEL_URL = "./assets/models/carconcept/CarConcept.gltf";
const GROUND_Y = 0; // tyre contact height in model units (lowest point of the treads)
const FRAME_Y = 0.108; // reference height the hero framing was tuned to; kept so the composition does not move
const CAR_LEN = 4.36;
const CAR_MID_Z = 0.24;
// Door hinge (model units): front of the door, just under the window line. The rear lifts and swings out.
const HINGE = { L: new THREE.Vector3(0.95, 0.8, 0.9), R: new THREE.Vector3(-0.95, 0.8, 0.9) };
const DOOR_LIFT = THREE.MathUtils.degToRad(68);
const DOOR_OUT = THREE.MathUtils.degToRad(12);

const canvas = document.getElementById("hero-car-canvas");
const V = (window.VELORE = window.VELORE || {});
V.heroState = V.heroState || { door: 0, cam: 0 };

if (canvas) init().catch((err) => {
  console.error("VELORÉ 3D car failed to load; showing the photo fallback.", err);
  V.car3dFailed = true; // read by hero.js if it starts after this
  document.dispatchEvent(new CustomEvent("velore:car-failed"));
});

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // only the doors move the shadow; camera moves reuse it

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(20, 1, 0.05, 100);

  // Warm key light from the upper front-left, as in the reference studio.
  const key = new THREE.DirectionalLight(0xffe6cc, 2.2);
  key.position.set(1.5, 8, 2.5); // high, so the shadow falls under the car where the camera sees it
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 8;
  key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  scene.add(key);
  const fill = new THREE.HemisphereLight(0xfff4e8, 0x4a3a2e, 0.6);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd2a8, 0);
  rim.position.set(-3, 3, -6);
  scene.add(rim);

  // Soft contact shadow + a reflection that fades out away from the car.
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.32 }));
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = GROUND_Y + 0.002;
  shadowFloor.receiveShadow = true;
  shadowFloor.material.depthWrite = false; // must not hide the reflection 2 mm below it
  scene.add(shadowFloor);

  // Contact shadow: a soft dark ellipse right under the body, which grounds the car more than the shadow map alone.
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 5.2),
    new THREE.MeshBasicMaterial({ map: radialTexture(), transparent: true, depthWrite: false, opacity: 0.75 })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, GROUND_Y + 0.004, CAR_MID_Z);
  contact.renderOrder = 2;
  scene.add(contact);

  const mirror = new Reflector(new THREE.PlaneGeometry(14, 10), {
    textureWidth: 1024,
    textureHeight: 1024,
    shader: fadingReflectorShader(),
  });
  mirror.material.transparent = true;
  mirror.material.uniforms.strength.value = 0.38;
  mirror.renderOrder = 1;
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, GROUND_Y, CAR_MID_Z);
  scene.add(mirror);

  // ---- Car ----
  const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
  const car = gltf.scene;
  car.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const m = o.material;
    if (m.name === "Paint 1 Carmine") restyle(m, { color: 0xb3121b, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }); // gloss red
    if (m.name === "Paint 2 Carmine") restyle(m, { color: 0x6a0a10, metalness: 0.6, roughness: 0.36 }); // deep red trim
    if (m.name === "Interior 3 Carmine") restyle(m, { color: 0x8c141b, roughness: 0.55 }); // red leather
    if (m.name === "Brake") restyle(m, { color: 0xc8141c }); // red calipers
    if (m.name === "Tireside") { m.map = null; restyle(m, { color: 0x141414 }); } // drop the green tyre-brand lettering
    if (m.name === "Signallight" && m.emissive) m.emissive.setHex(0x000000);
  });
  const mats = {}; // by material name, for the configurator's still renders
  car.traverse((o) => { if (o.isMesh) mats[o.material.name] = o.material; });
  // The sample model carries Khronos logos on the plate and steering hub; a VELORÉ car shows neither.
  ["License_Plate", "InteriorSteeringEmblem"].forEach((n) => { const o = car.getObjectByName(n); if (o) o.visible = false; });
  scene.add(car);

  // Re-parent each door onto a pivot at its hinge so one rotation opens the whole door.
  const doors = ["L", "R"].map((side) => {
    const door = car.getObjectByName(`BodyDoor${side}Color1`);
    const pivot = new THREE.Object3D();
    pivot.position.copy(HINGE[side]);
    pivot.rotation.order = "YXZ";
    // Pivot hangs off the glTF root (identity transform) so HINGE and the rotation axes are model coordinates;
    // the door's own parent part has a transform of its own.
    car.add(pivot);
    pivot.attach(door);
    return { pivot, out: side === "L" ? -1 : 1 };
  });

  // ---- Camera framing ----
  // Side view: level camera on the +X side (nose points left), car spanning ~84% of the width,
  // tyres sitting ~22% above the bottom edge. Portrait screens let the car fill the width instead.
  const target = new THREE.Vector3();
  function frame(state) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const aspect = w / h;
    const wide = aspect >= 1;
    camera.aspect = aspect;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // Centred, ~70% of the width, roof rising into the lower edge of the VELORÉ wordmark behind it
    // (wordmark placement: .hero-wordmark in css/input.css). Portrait: car fills the width.
    // On wide-but-short screens the width-based size would make the car too tall and hide the wordmark,
    // so its height is capped at ~25% of the screen (car height/length ≈ 0.24).
    const span = wide ? Math.min(0.78, 1.1 / aspect) : 0.92;
    const groundFromBottom = wide ? (aspect < 1.5 ? 0.3 : 0.26) : 0.5; // 4:3 screens: lift car so the caption below clears the wheels
    const visW = CAR_LEN / span;
    const visH = visW / aspect;
    const dist = visH / (2 * tan);
    const lookY = FRAME_Y + (0.5 - groundFromBottom) * visH;

    // Push-in toward the cabin, then a slow drift once cam passes 1.
    const p = THREE.MathUtils.clamp(state.cam, 0, 1);
    const e = p * p * (3 - 2 * p);
    const drift = Math.max(0, state.cam - 1);
    const camDist = THREE.MathUtils.lerp(dist, dist / 1.4, e) - drift * 0.3;
    // While pushing in, the cabin drifts right so scene 2's headline (top-left) stays clear.
    // Screen-right is -Z from this side, so aiming at +Z of the car shifts it right on screen.
    const offX = wide ? (aspect < 1.5 ? 0.3 : 0.2) * e : 0; // 4:3: push the car further right of the cockpit text
    const shift = offX * 2 * camDist * tan * aspect;
    const z = THREE.MathUtils.lerp(CAR_MID_Z, 0.45, e) + shift + drift * 0.2;
    const y = THREE.MathUtils.lerp(lookY, 0.9, e);
    camera.position.set(camDist, y + drift * 0.04, z);
    target.set(0, y, z);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  }

  function pose(state) {
    const d = THREE.MathUtils.clamp(state.door, 0, 1);
    doors.forEach(({ pivot, out }) => {
      pivot.rotation.x = d * DOOR_LIFT; // positive lifts the rear edge (nose points +Z)
      pivot.rotation.y = out * d * DOOR_OUT;
    });
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  }

  let dirty = true;
  let lastDoor = -1;
  let lastCam = -1;
  let shadowDoor = -1;
  let busy = false; // a configurator still owns the renderer
  function render() {
    if (!dirty || busy) return;
    dirty = false;
    pose(V.heroState);
    frame(V.heroState);
    if (V.heroState.door !== shadowDoor) {
      shadowDoor = V.heroState.door;
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener("resize", () => { resize(); dirty = true; });

  // ---- Dark "Detail points" renders of the same car ----
  function mood(dark) {
    scene.environmentIntensity = dark ? 0.35 : 1;
    key.intensity = dark ? 1.4 : 2.2;
    fill.intensity = dark ? 0.12 : 0.6;
    rim.intensity = dark ? 3.2 : 0;
    shadowFloor.material.opacity = dark ? 0.6 : 0.32;
    mirror.material.uniforms.strength.value = dark ? 0.22 : 0.38;
    renderer.setClearColor(0x0b0a09, dark ? 1 : 0);
  }

  const SHOTS = [
    // [camera position, look-at, door 0..1]
    [[0.55, 0.95, 0.35], [0, 0.72, 1.35], 1],   // 01 cabin: over the seat toward yoke and dash
    [[-2.8, 0.7, -4.0], [0, 0.55, 0.0], 0],     // 02 aerodynamics: low rear three-quarter
    [[2.5, 0.5, 4.1], [0, 0.55, 0.9], 0],       // 03 core: low front three-quarter
    [[2.6, 1.05, 0.9], [0.2, 0.62, -0.2], 1],   // 04 craftsmanship: seats through the open door
  ];

  async function shoot([pos, look, door]) {
    pose({ door });
    renderer.shadowMap.needsUpdate = true;
    shadowDoor = -1;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.fov = 32;
    camera.position.set(...pos);
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    return URL.createObjectURL(blob);
  }

  // Rendered before the canvas is shown, so these frames never flash on screen.
  mood(true);
  const urls = [];
  for (const s of SHOTS) urls.push(await shoot(s));
  mood(false);
  camera.fov = 20;
  const detailShots = Promise.resolve(urls);
  renderer.setAnimationLoop(render);

  // ---- Configurator stills (js/configurator.js) ----
  // Rendered into this same canvas at a fixed size, copied out, then the hero view is restored.
  // Only called while the configurator is on screen, i.e. long after the pinned hero has scrolled away.
  // Long lens for the exterior: a far camera and narrow field avoid the wide-angle "toy" distortion.
  const STILLS = {
    exterior: { pos: [9.1, 2.0, 10.75], look: [0, 0.5, 0.5], door: 0, fov: 12.5 }, // front three-quarter
    interior: { pos: [2.4, 1.15, -0.6], look: [0, 0.65, 0.4], door: 1, fov: 36 },  // seats, from behind the open door
  };
  const STILL_W = 2400; // 1.5x the displayed size, downscaled by the browser for clean edges
  const STILL_H = 1500;

  // Photographic look for the stills only (the hero keeps its own lighting):
  // a real studio HDRI for reflections, smooth clearcoat paint instead of the model's grainy flake normal.
  // HDRI: "Studio Small 09" by Poly Haven, CC0 (assets/env).
  let studioEnv = null;
  async function loadStudio() {
    if (studioEnv) return studioEnv;
    try {
      const hdr = await new RGBELoader().loadAsync("./assets/env/studio_small_09_1k.hdr");
      studioEnv = pmrem.fromEquirectangular(hdr).texture;
      hdr.dispose();
    } catch (err) {
      console.warn("VELORÉ: studio HDRI failed to load; configurator uses the hero lighting.", err);
      studioEnv = scene.environment;
    }
    return studioEnv;
  }
  function studio(on, saved) {
    if (on) {
      saved.push(["env", scene.environment, scene.environmentIntensity, key.intensity, fill.intensity, renderer.toneMappingExposure]);
      scene.environment = studioEnv;
      scene.environmentIntensity = 0.9;
      key.intensity = 1.5;
      fill.intensity = 0.25;
      renderer.toneMappingExposure = 1.0;
      ["Paint 1 Carmine", "Paint 2 Carmine"].forEach((n) => {
        const m = mats[n];
        if (!m) return;
        saved.push([m, "normalScale", m.normalScale.clone()]);
        m.normalScale.setScalar(0.03);
      });
    }
  }
  // Dark photo studio around the car, shown only in the stills so the hero is untouched:
  // a pool of light on the floor (the real shadow and reflection layers sit on top of it) and a back wall
  // lit just above the horizon, like a cyclorama. Colours bypass tone mapping so floor and wall meet exactly.
  const FLOOR_FAR = "#0e0e10";
  function gradientTexture(w, h, radial, stops) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    const grd = radial ? g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2) : g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => grd.addColorStop(o, col));
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const stage = new THREE.Group();
  const stageFloor = new THREE.Mesh(
    new THREE.CircleGeometry(8.5, 96),
    new THREE.MeshBasicMaterial({
      toneMapped: false,
      map: gradientTexture(512, 512, true, [[0, "#3c3c43"], [0.3, "#2a2a30"], [0.6, "#18181c"], [0.85, "#101012"], [1, FLOOR_FAR]]),
    })
  );
  stageFloor.rotation.x = -Math.PI / 2;
  stageFloor.scale.set(1, 1.4, 1); // longer along the car
  stageFloor.position.set(0, GROUND_Y - 0.003, CAR_MID_Z); // under the reflection and shadow layers
  // Sphere v runs bottom to top: canvas row 0 is the zenith, row 256 the horizon.
  const stageWall = new THREE.Mesh(
    new THREE.SphereGeometry(80, 64, 32),
    new THREE.MeshBasicMaterial({
      toneMapped: false,
      side: THREE.BackSide,
      map: gradientTexture(4, 512, false, [[0, "#050506"], [0.33, "#08080a"], [0.45, "#111114"], [0.497, "#1d1d22"], [0.5, FLOOR_FAR], [1, FLOOR_FAR]]),
    })
  );
  stage.add(stageFloor, stageWall);
  stage.visible = false;
  scene.add(stage);

  let queue = Promise.resolve();
  function renderStill(view, overrides = {}) {
    const run = async () => {
      const shot = typeof view === "string" ? STILLS[view] : view; // or a custom { pos, look, door, fov }
      await loadStudio();
      busy = true;
      // Apply material overrides, remembering the hero's values.
      const saved = [];
      studio(true, saved);
      Object.entries(overrides).forEach(([name, props]) => {
        const m = mats[name];
        if (!m) return;
        Object.entries(props).forEach(([k, v]) => {
          if (k === "color") { saved.push([m, k, m.color.getHex()]); m.color.setHex(v); }
          else if (k in m) { saved.push([m, k, m[k]]); m[k] = v; }
        });
      });
      try {
        renderer.setPixelRatio(1);
        renderer.setSize(STILL_W, STILL_H, false);
        pose({ door: shot.door });
        renderer.shadowMap.needsUpdate = true;
        shadowDoor = -1;
        camera.aspect = 1.6;
        camera.fov = shot.fov;
        camera.position.set(...shot.pos);
        camera.lookAt(...shot.look);
        camera.updateProjectionMatrix();
        stage.visible = true;
        shadowFloor.material.opacity = 0.7; // on the dark floor the shadow needs more weight to ground the car
        contact.material.opacity = 1;
        mirror.material.uniforms.strength.value = 0.2; // satin floor: a faint reflection, not a mirror
        renderer.render(scene, camera);
        const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.92));
        return URL.createObjectURL(blob);
      } finally {
        stage.visible = false;
        shadowFloor.material.opacity = 0.32;
        contact.material.opacity = 0.75;
        mirror.material.uniforms.strength.value = 0.38;
        saved.reverse().forEach(([m, k, v, ...rest]) => {
          if (m === "env") {
            scene.environment = k;
            scene.environmentIntensity = v;
            [key.intensity, fill.intensity, renderer.toneMappingExposure] = rest;
          } else if (k === "color") m.color.setHex(v);
          else if (v && v.isVector2) m[k].copy(v);
          else m[k] = v;
        });
        camera.fov = 20;
        resize();
        busy = false;
        dirty = true; // redraw the hero frame
      }
    };
    const p = queue.then(run, run);
    queue = p.catch(() => {});
    return p;
  }

  V.car3d = {
    update(state) {
      if (state) Object.assign(V.heroState, state);
      // Re-render only when the pose actually changed: scroll fires this every tick.
      const { door, cam } = V.heroState;
      if (door !== lastDoor || cam !== lastCam) {
        lastDoor = door;
        lastCam = cam;
        dirty = true;
      }
    },
    detailShots,
    renderStill,
  };
  canvas.classList.add("is-ready");
  document.dispatchEvent(new CustomEvent("velore:car-ready"));
}

/** Black-to-transparent radial gradient, used for the contact shadow. */
function radialTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,0.85)");
  grd.addColorStop(0.55, "rgba(0,0,0,0.45)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function restyle(mat, props) {
  Object.entries(props).forEach(([k, v]) => {
    if (k === "color") mat.color.setHex(v);
    else if (k in mat) mat[k] = v;
  });
  mat.needsUpdate = true;
}

/** Reflector shader whose reflection fades with distance from the car instead of being a hard mirror. */
function fadingReflectorShader() {
  return {
    name: "FadingReflectorShader",
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      strength: { value: 0.4 },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vUv;
      varying vec2 vLocal;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main() {
        vUv = textureMatrix * vec4(position, 1.0);
        vLocal = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float strength;
      varying vec4 vUv;
      varying vec2 vLocal;
      #include <logdepthbuf_pars_fragment>
      void main() {
        #include <logdepthbuf_fragment>
        vec4 base = texture2DProj(tDiffuse, vUv);
        // Local x = car width, local y = car length (plane is rotated flat). Strongest under the car.
        float fade = 1.0 - smoothstep(0.1, 1.0, length(vLocal / vec2(3.0, 4.4)));
        gl_FragColor = vec4(base.rgb, base.a * strength * fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  };
}
