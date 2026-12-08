/**
 * VELORÉ — Hero scroll sequence (choreography matched to the "Space" reference video)
 *
 * Pins #hero and scrubs one timeline with the scroll. The timeline drives the 3D car (doors, camera)
 * through window.VELORE.heroState, and the ink-blob dissolve into the dark "Detail points" scene.
 * Text does not scrub: crossing a point in the timeline plays it in or out on its own clock, as in the
 * reference — letters type in left to right from a warm blurred brown, and ink blobs eat them on exit.
 *
 *   timeline   0 ─ 2.4  doors rise            (wordmark eaten at 1.9; scene 1 is only the car and the wordmark)
 *              2.0 ─ 3.4  camera pushes into the cabin   (title 2 types in at 2.8)
 *              3.4 ─ 4.4  slow drift                     (title 2 eaten at 4.3)
 *              4.4 ─ 5.8  ink blobs reveal the dark scene (title 3 + cards at 5.6)
 *              6.8 ─ 9.6  cards fill in one by one
 */
(function () {
  "use strict";

  const T = {
    doorEnd: 2.4,
    title1Out: 1.9,
    camStart: 2.0,
    camEnd: 3.4,
    title2In: 2.8,
    driftEnd: 4.4,
    title2Out: 4.3,
    blobStart: 4.4,
    blobDur: 1.4,
    darkHeader: 5.2,
    title3In: 5.6,
    cardsStart: 6.8,
    cardStep: 0.7,
    end: 10,
  };
  const CARD_COUNT = 4;
  const WARM = "#9a6844"; // letters start in this warm brown, as in the reference
  const INK = "#111114";
  const WHITE = "#F5F3EE";

  /** Wrap every character in a span. Returns the char spans in reading order. */
  function splitChars(el) {
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    if (!el.children.length) {
      const line = document.createElement("span");
      line.className = "block";
      line.textContent = el.textContent.trim();
      el.textContent = "";
      el.appendChild(line);
    }
    const chars = [];
    Array.from(el.children).forEach((line) => {
      const words = line.textContent.trim().split(/\s+/);
      line.textContent = "";
      line.setAttribute("aria-hidden", "true");
      words.forEach((word, i) => {
        const w = document.createElement("span");
        w.className = "inline-block whitespace-nowrap";
        for (const ch of word) {
          const c = document.createElement("span");
          c.className = "inline-block";
          c.textContent = ch;
          w.appendChild(c);
          chars.push(c);
        }
        line.appendChild(w);
        if (i < words.length - 1) line.appendChild(document.createTextNode(" "));
      });
    });
    return chars;
  }

  // ---------------------------------------------------------------------------
  // Ink-blob "eat" for text and UI: growing holes in a CSS mask (one radial gradient per blob,
  // intersected), so the element is eaten away in organic patches instead of fading.
  // ---------------------------------------------------------------------------
  const MASK_UNPREFIXED = window.CSS && CSS.supports("mask-composite", "intersect");

  function setMask(el, layers) {
    if (MASK_UNPREFIXED) {
      el.style.maskImage = layers;
      el.style.maskComposite = layers ? "intersect" : "";
    } else {
      el.style.webkitMaskImage = layers;
      el.style.webkitMaskComposite = layers ? "source-in" : "";
    }
  }

  function blobEat(gsap, el, duration) {
    const box = el.getBoundingClientRect();
    const reach = Math.max(box.width, box.height) * 0.8;
    const tl = gsap.timeline();
    if (!box.width) return tl.set(el, { autoAlpha: 0 });
    const layers = [];
    for (let i = 0; i < 7; i++) {
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      const v = `--eat${i}`;
      el.style.setProperty(v, "0px");
      // Two offset circles per blob give the lumpy edge of the reference's ink patches.
      layers.push(`radial-gradient(circle at ${x}% ${y}%, transparent var(${v}), #000 calc(var(${v}) + 1px))`);
      layers.push(`radial-gradient(circle at ${x + 7}% ${y - 9}%, transparent calc(var(${v}) * 0.62), #000 calc(var(${v}) * 0.62 + 1px))`);
      tl.to(el, { [v]: `${reach}px`, duration, ease: "power2.in" }, Math.random() * duration * 0.45);
    }
    setMask(el, layers.join(","));
    return tl.set(el, { autoAlpha: 0 }).call(() => setMask(el, ""));
  }

  /**
   * A title plus its supporting UI that enter and leave together.
   * show(): letters type in; extras rise in after `extrasDelay`. hide(): everything is eaten by ink blobs.
   */
  function textGroup(gsap, { title, extras, color, extrasDelay, reduced }) {
    const chars = splitChars(title);
    const all = [title, ...extras];
    gsap.set(all, { autoAlpha: 0 });
    let shown = false;
    let tl = null;

    return {
      set(on) {
        if (on === shown) return;
        shown = on;
        if (tl) tl.kill();
        tl = gsap.timeline();
        if (on) {
          all.forEach((el) => setMask(el, ""));
          tl.set(title, { autoAlpha: 1 });
          if (reduced) {
            tl.fromTo(chars, { autoAlpha: 0, color }, { autoAlpha: 1, duration: 0.4 }, 0);
            if (extras.length) tl.fromTo(extras, { autoAlpha: 0, y: 0 }, { autoAlpha: 1, duration: 0.4 }, 0);
          } else {
            tl.fromTo(
              chars,
              { autoAlpha: 0, filter: "blur(10px)", color: WARM },
              { autoAlpha: 1, filter: "blur(0px)", color, duration: 0.55, ease: "power2.out", stagger: 0.028 },
              0
            );
            if (extras.length) tl.fromTo(extras, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.12 }, extrasDelay);
          }
        } else if (reduced) {
          tl.to(all, { autoAlpha: 0, duration: 0.3 });
        } else {
          all.forEach((el) => {
            if (gsap.getProperty(el, "autoAlpha") > 0) tl.add(blobEat(gsap, el, 0.55), Math.random() * 0.12);
          });
        }
      },
    };
  }

  // ---------------------------------------------------------------------------
  // Full-screen ink-blob reveal of an image (scene 2 -> 3), drawn on a canvas.
  // ---------------------------------------------------------------------------
  function createBlobReveal(canvas, src) {
    const ctx = canvas.getContext("2d");
    let img = new Image();
    img.src = src;
    let progress = 0;

    let seed = 7; // fixed seed: the same blob pattern on every visit
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const blobs = Array.from({ length: 18 }, () => ({
      x: rand(),
      y: rand(),
      delay: rand() * 0.55,
      size: 0.35 + rand() * 0.45,
      ph1: rand() * Math.PI * 2,
      ph2: rand() * Math.PI * 2,
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      draw(progress);
    }

    function drawCover() {
      const cw = canvas.width;
      const ch = canvas.height;
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      // Matches the gradient overlay on #hero-s3-media.
      const g = ctx.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(0.5, "rgba(0,0,0,0.1)");
      g.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
    }

    function draw(p) {
      progress = p;
      const cw = canvas.width;
      const ch = canvas.height;
      ctx.clearRect(0, 0, cw, ch);
      if (p <= 0 || !img.complete || !img.naturalWidth) return;
      const diag = Math.hypot(cw, ch);
      ctx.save();
      ctx.beginPath();
      blobs.forEach((b) => {
        const local = Math.min(1, Math.max(0, (p - b.delay) / (1 - b.delay)));
        if (local <= 0) return;
        const r = local * local * b.size * diag;
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const rr = r * (1 + 0.2 * Math.sin(3 * a + b.ph1 + p * 4) + 0.12 * Math.sin(5 * a + b.ph2 - p * 3));
          const x = b.x * cw + Math.cos(a) * rr;
          const y = b.y * ch + Math.sin(a) * rr;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
      });
      ctx.clip();
      drawCover();
      ctx.restore();
    }

    window.addEventListener("resize", resize);
    resize();
    return {
      draw,
      setSource(url) {
        img = new Image();
        img.addEventListener("load", () => draw(progress));
        img.src = url;
      },
    };
  }

  // ---------------------------------------------------------------------------

  function init() {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const V = (window.VELORE = window.VELORE || {});
    const state = (V.heroState = V.heroState || { door: 0, cam: 0 });

    const s2 = hero.querySelector(".hero-s2");
    const s3 = hero.querySelector(".hero-s3");
    if (!gsap || !ScrollTrigger) {
      // Without GSAP only scene 1 is shown, so the page stays usable.
      s2.style.display = "none";
      s3.style.display = "none";
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.innerWidth < 768; // shortcut: decided once at load; a resize across 768px keeps the first setup.
    const header = document.getElementById("site-header");
    const media3 = document.getElementById("hero-s3-media");
    const s3Imgs = gsap.utils.toArray(".hero-s3-img", hero);
    const cards = gsap.utils.toArray(".detail-card", hero);
    const blob = createBlobReveal(document.getElementById("hero-blob-canvas"), s3Imgs[0].getAttribute("src"));
    gsap.set(".hero-s3-hint", { xPercent: -50, yPercent: -50 });

    const groups = [
      textGroup(gsap, {
        title: hero.querySelector(".hero-title"),
        extras: [],
        color: INK,
        extrasDelay: 0,
        reduced,
      }),
      textGroup(gsap, { title: hero.querySelector(".hero-title-2"), extras: [hero.querySelector(".hero-s2-body")], color: INK, extrasDelay: 0.7, reduced }),
      textGroup(gsap, { title: hero.querySelector(".hero-title-3"), extras: [...hero.querySelectorAll(".hero-s3-hint, #innovation-dock")], color: WHITE, extrasDelay: 0.5, reduced }),
    ];

    // ---- 3D car hookup ----
    const carUpdate = () => V.car3d && V.car3d.update();
    function onCarReady() {
      carUpdate();
      V.car3d.detailShots.then((urls) => {
        urls.forEach((url, i) => s3Imgs[i] && (s3Imgs[i].src = url));
        blob.setSource(urls[0]);
      });
    }
    if (V.car3d) onCarReady();
    else document.addEventListener("velore:car-ready", onCarReady, { once: true });
    const onCarFailed = () => {
      gsap.set("#hero-car-fallback", { autoAlpha: 1 });
      gsap.set(".hero-loader", { display: "none" });
    };
    if (V.car3dFailed) onCarFailed();
    else document.addEventListener("velore:car-failed", onCarFailed, { once: true });

    // ---- Detail-points cards: fill in one by one with scroll; hover previews ----
    let scrollIdx = -1;
    let shownBg = 0;
    function showBg(idx) {
      if (idx === shownBg) return;
      shownBg = idx;
      s3Imgs.forEach((img, i) => gsap.to(img, { opacity: i === idx ? 1 : 0, duration: reduced ? 0 : 0.7, ease: "power2.out", overwrite: true }));
    }
    function paintCards(activeUpTo, hoverIdx) {
      cards.forEach((card, i) => {
        card.classList.toggle("is-active", i <= activeUpTo || i === hoverIdx);
        card.setAttribute("aria-selected", String(i === (hoverIdx ?? activeUpTo)));
      });
    }
    function setScrollIdx(idx) {
      if (idx === scrollIdx) return;
      scrollIdx = idx;
      paintCards(idx);
      showBg(Math.max(idx, 0));
    }
    cards.forEach((card, i) => {
      const preview = () => {
        paintCards(scrollIdx, i);
        showBg(i);
      };
      card.addEventListener("mouseenter", preview);
      card.addEventListener("focus", preview);
      card.addEventListener("click", preview);
      card.addEventListener("mouseleave", () => {
        paintCards(scrollIdx);
        showBg(Math.max(scrollIdx, 0));
      });
    });
    paintCards(-1);

    // ---- Scrubbed timeline: car + scene dissolve ----
    const blobState = { p: 0 };
    const tl = gsap.timeline({ defaults: { ease: "none" } });
    tl.to(state, { door: 1, duration: T.doorEnd, ease: "power1.inOut" }, 0)
      .to(state, { cam: 1, duration: T.camEnd - T.camStart }, T.camStart)
      .to(state, { cam: 1.3, duration: T.driftEnd - T.camEnd }, T.camEnd)
      .to(blobState, {
        p: 1,
        duration: T.blobDur,
        onUpdate: () => {
          blob.draw(blobState.p);
          media3.style.opacity = blobState.p >= 1 ? "1" : "0";
        },
      }, T.blobStart)
      .to({}, { duration: T.end - (T.blobStart + T.blobDur) });

    let introDone = false;
    let intro = null;
    function sync() {
      const t = tl.time();
      if (t <= T.blobStart + T.blobDur) carUpdate(); // hidden behind the dark scene after that
      if (header) header.classList.toggle("is-hero-dark", t >= T.darkHeader);
      setScrollIdx(t < T.cardsStart ? -1 : Math.min(CARD_COUNT - 1, Math.floor((t - T.cardsStart) / T.cardStep)));
      if (!introDone) {
        if (t > 0.02 && intro) intro.progress(1); // scrolling skips the intro instead of waiting for it
        return;
      }
      groups[0].set(t < T.title1Out);
      groups[1].set(t >= T.title2In && t < T.title2Out);
      groups[2].set(t >= T.title3In);
    }
    // On the timeline, not the ScrollTrigger: scrub makes the timeline trail the scroll.
    tl.eventCallback("onUpdate", sync);

    ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: mobile ? "+=360%" : "+=520%",
      pin: true,
      scrub: reduced ? true : 1.2,
      animation: tl,
    });

    // ---- Page-load intro (reference 0.8s–2.4s): title types in, then card and CTA ----
    const finishIntro = () => {
      introDone = true;
      sync();
    };
    if (reduced || window.scrollY > 10) {
      finishIntro();
      return;
    }
    intro = gsap.timeline({ onComplete: finishIntro })
      .from(header, { autoAlpha: 0, y: -12, duration: 0.8, ease: "power3.out" }, 0.2)
      .call(() => groups[0].set(true), null, 0.8)
      .to({}, { duration: 2.4 }, 0.8);
  }

  window.VELORE = window.VELORE || {};
  window.VELORE.Hero = { init };
})();
