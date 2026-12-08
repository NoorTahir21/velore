/**
 * VELORÉ — Configurator section (#configurator).
 *
 * The picture is a live still of the hero's 3D car: js/car3d.js renderStill(view, overrides) repaints
 * the model's own materials, renders one frame and hands back a JPEG of the car in a dark studio. So paint, wheel finish and leather
 * are real changes to the car, not filters. Stills are cached per combination.
 *
 * Everything flows through one state object and one update(): pick → state → controls, labels,
 * summary and the picture. The enquiry button reads the same state.
 */
(function () {
  "use strict";

  // Material names come from the glTF model (assets/models/carconcept). Paint 2 is the lower body trim.
  const OPTIONS = {
    paint: [
      { id: "obsidian", name: "Obsidian Black", swatch: "#0c0c0f", mats: { "Paint 1 Carmine": { color: 0x0a0a0c, metalness: 0.5, roughness: 0.28 }, "Paint 2 Carmine": { color: 0x050506 } } },
      { id: "glacier", name: "Glacier White", swatch: "#ecebe7", mats: { "Paint 1 Carmine": { color: 0xe6e5e1, metalness: 0.1, roughness: 0.3 }, "Paint 2 Carmine": { color: 0x9a9893 } } },
      { id: "titanium", name: "Titanium Silver", swatch: "#a3a5a8", mats: { "Paint 1 Carmine": { color: 0x8e9195, metalness: 0.75, roughness: 0.3 }, "Paint 2 Carmine": { color: 0x3c3e41 } } },
      { id: "midnight", name: "Midnight Blue", swatch: "#14224a", mats: { "Paint 1 Carmine": { color: 0x0e1a3c, metalness: 0.6, roughness: 0.3 }, "Paint 2 Carmine": { color: 0x070c1c } } },
      { id: "racing", name: "Racing Green", swatch: "#0f3d2a", mats: { "Paint 1 Carmine": { color: 0x0c3322, metalness: 0.5, roughness: 0.3 }, "Paint 2 Carmine": { color: 0x061810 } } },
      { id: "burgundy", name: "Burgundy Red", swatch: "#6a0f1c", mats: { "Paint 1 Carmine": { color: 0x5c0b16, metalness: 0.55, roughness: 0.3 }, "Paint 2 Carmine": { color: 0x2a050a } } },
    ],
    // One spoke design in the model, so the three wheels differ in finish (rims and calipers).
    wheels: [
      { id: "aero", name: "Aero", note: "Satin silver, graphite calipers", swatch: "#c9cbce", mats: { Rim1: { color: 0xc0c3c7, metalness: 0.9, roughness: 0.3 }, Rim2: { color: 0xd8dadd, metalness: 1, roughness: 0.25 }, Brake: { color: 0x2a2a2c } } },
      { id: "sport", name: "Sport", note: "Gloss black, red calipers", swatch: "#151517", mats: { Rim1: { color: 0x101012, metalness: 0.6, roughness: 0.15 }, Rim2: { color: 0x1a1a1c, metalness: 0.6, roughness: 0.15 }, Brake: { color: 0xc8141c } } },
      { id: "performance", name: "Performance", note: "Forged bronze, gold calipers", swatch: "#8a6a3e", mats: { Rim1: { color: 0x8a6838, metalness: 1, roughness: 0.3 }, Rim2: { color: 0x8a6838, metalness: 1, roughness: 0.3 }, Brake: { color: 0xc9a227 } } },
    ],
    interior: [
      { id: "obsidian", name: "Obsidian Leather", swatch: "#1b1b1d", mats: { "Interior 3 Carmine": { color: 0x161618, roughness: 0.6 } } },
      { id: "ivory", name: "Ivory Interior", swatch: "#e2d9c8", mats: { "Interior 3 Carmine": { color: 0xd6ccb8, roughness: 0.6 } } },
      { id: "cognac", name: "Cognac Interior", swatch: "#7a4423", mats: { "Interior 3 Carmine": { color: 0x6a3519, roughness: 0.55 } } },
    ],
  };
  const VEHICLE = "VELORÉ GT";
  const state = { paint: "burgundy", wheels: "sport", interior: "cognac", tab: "paint" };

  const find = (group, id) => OPTIONS[group].find((o) => o.id === id);
  const label = (group) => {
    const o = find(group, state[group]);
    return group === "wheels" ? `${o.name} — ${o.note.split(",")[0]}` : o.name;
  };

  function init() {
    const root = document.getElementById("configurator");
    if (!root) return;
    const V = window.VELORE || {};
    const gsap = window.gsap;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage = root.querySelector(".cfg-stage");
    const imgs = [...root.querySelectorAll(".cfg-img")];
    const viewLabel = root.querySelector(".cfg-view-label");
    let front = 0; // which of the two stacked images is showing

    // ---- Build the option controls from OPTIONS ----
    Object.keys(OPTIONS).forEach((group) => {
      const box = root.querySelector(`[data-cfg-group="${group}"]`);
      OPTIONS[group].forEach((o) => {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "radio");
        b.dataset.cfgOption = o.id;
        if (group === "wheels") {
          b.className = "cfg-row";
          b.innerHTML = `<span class="cfg-dot" style="background:${o.swatch}"></span><span class="cfg-row-name">${o.name}</span><span class="cfg-row-note">${o.note}</span>`;
        } else {
          b.className = "cfg-swatch";
          b.title = o.name;
          b.setAttribute("aria-label", o.name);
          b.innerHTML = `<span style="background:${o.swatch}"></span>`;
        }
        box.append(b);
      });
      // One listener per group
      box.addEventListener("click", (e) => {
        const b = e.target.closest("[data-cfg-option]");
        if (b && state[group] !== b.dataset.cfgOption) set({ [group]: b.dataset.cfgOption });
      });
      // Radio-group keyboard pattern: arrows move and select, one tab stop per group
      box.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const ids = OPTIONS[group].map((o) => o.id);
        const next = ids[(ids.indexOf(state[group]) + step + ids.length) % ids.length];
        set({ [group]: next });
        box.querySelector(`[data-cfg-option="${next}"]`).focus();
      });
    });

    root.querySelector(".cfg-tabs").addEventListener("click", (e) => {
      const t = e.target.closest("[data-cfg-tab]");
      if (t && t.dataset.cfgTab !== state.tab) set({ tab: t.dataset.cfgTab });
    });
    root.querySelector(".cfg-tabs").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const tabs = Object.keys(OPTIONS);
      const next = tabs[(tabs.indexOf(state.tab) + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      set({ tab: next });
      root.querySelector(`[data-cfg-tab="${next}"]`).focus();
    });

    document.getElementById("cfg-enquire").addEventListener("click", () => {
      const msg = `I would like to discuss this configuration of the ${VEHICLE}: exterior ${label("paint")}, ${label("wheels")} wheels, ${label("interior")}.`;
      if (V.Enquiry && V.Enquiry.open) V.Enquiry.open(VEHICLE, msg);
    });

    // ---- The single update path ----
    function set(patch) {
      const prevTab = state.tab;
      Object.assign(state, patch);

      Object.keys(OPTIONS).forEach((group) => {
        root.querySelectorAll(`[data-cfg-group="${group}"] [data-cfg-option]`).forEach((b) => {
          const on = b.dataset.cfgOption === state[group];
          b.setAttribute("aria-checked", on);
          b.tabIndex = on ? 0 : -1;
          b.classList.toggle("is-active", on);
        });
        root.querySelectorAll(`[data-cfg-name="${group}"]`).forEach((el) => (el.textContent = label(group)));
      });

      root.querySelectorAll("[data-cfg-tab]").forEach((t) => {
        const on = t.dataset.cfgTab === state.tab;
        t.setAttribute("aria-selected", on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(`cfg-pane-${t.dataset.cfgTab}`).hidden = !on;
      });
      if (state.tab !== prevTab && gsap && !reduced) {
        gsap.fromTo(`#cfg-pane-${state.tab}`, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" });
      }

      show();
    }

    // ---- Picture ----
    const view = () => (state.tab === "interior" ? "interior" : "exterior");
    const cache = new Map();
    let live = false; // the 3D car is ready and the section is near the screen
    let failed = false;

    function still(v) {
      // Interior view looks through the open door, so the paint shows there too; wheels do not.
      const key = v === "interior" ? `i:${state.paint}:${state.interior}` : `e:${state.paint}:${state.wheels}`;
      if (!cache.has(key)) {
        const overrides = Object.assign({}, find("paint", state.paint).mats, find("wheels", state.wheels).mats, find("interior", state.interior).mats);
        cache.set(key, V.car3d.renderStill(v, overrides).catch((err) => { cache.delete(key); throw err; }));
      }
      return { key, url: cache.get(key) };
    }

    let shown = "";
    let request = 0;
    function show() {
      viewLabel.textContent = view() === "interior" ? "Interior" : "Exterior";
      root.querySelector(".cfg-view-name").textContent = view() === "interior" ? label("interior") : label("paint");
      if (!live || failed) return;
      const { key, url } = still(view());
      if (key === shown) return;
      const mine = ++request;
      stage.classList.add("is-busy");
      url.then((src) => {
        if (mine !== request) return; // a newer pick already took over
        const next = imgs[1 - front];
        next.onload = () => {
          stage.classList.remove("is-busy", "is-empty");
          next.alt = `${VEHICLE} in ${label("paint")}, ${view() === "interior" ? `${label("interior")} cabin seen through the open door` : `${label("wheels")} wheels, front three-quarter view`}`;
          imgs[front].alt = "";
          // Fade the previous still out as the next fades in, so the two never stack.
          const prev = imgs[front];
          if (gsap && !reduced) {
            gsap.killTweensOf(imgs);
            gsap.set(next, { zIndex: 2 });
            gsap.set(prev, { zIndex: 1 });
            gsap.fromTo(next, { autoAlpha: 0, scale: 1.025 }, { autoAlpha: 1, scale: 1, duration: 0.8, ease: "power3.out" });
            gsap.to(prev, { autoAlpha: 0, duration: 0.45, ease: "power2.out" });
          } else {
            if (gsap) gsap.killTweensOf(imgs);
            Object.assign(next.style, { opacity: 1, visibility: "visible" });
            Object.assign(prev.style, { opacity: 0, visibility: "hidden" });
          }
          front = 1 - front;
          shown = key;
        };
        next.src = src;
      }).catch(() => fail());
    }

    function fail() {
      failed = true;
      stage.classList.remove("is-busy", "is-empty");
      stage.classList.add("is-fallback");
      imgs[front].src = "./assets/images/velore-gt-featured.jpg";
      imgs[front].alt = `${VEHICLE} in a dark studio`;
      imgs[front].style.opacity = 1;
      imgs[front].style.visibility = "visible";
      root.querySelector(".cfg-note").textContent = "Live preview unavailable on this device. Your selections are still kept in the summary below.";
    }

    stage.classList.add("is-empty");
    set({});

    // Start rendering only when the car is ready and the section is close to the screen
    // (the stills borrow the hero's renderer, which is then well out of view).
    let near = false;
    const go = () => {
      if (live || !near) return;
      if (V.car3dFailed) return fail();
      if (!V.car3d || !V.car3d.renderStill) return;
      live = true;
      show();
    };
    new IntersectionObserver((entries) => {
      near = entries.some((e) => e.isIntersecting);
      go();
    }, { rootMargin: "400px 0px" }).observe(root);
    document.addEventListener("velore:car-ready", go);
    document.addEventListener("velore:car-failed", () => { if (near) fail(); });
  }

  window.VELORE = window.VELORE || {};
  window.VELORE.Configurator = { init, OPTIONS, state };
})();
