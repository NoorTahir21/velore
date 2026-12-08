/**
 * VELORÉ — Homepage sections after the hero.
 *
 * Markup opts in with data attributes, so each effect is written once:
 *   data-anim="words"   headline rises word by word through masks
 *   data-anim="fade"    fades up
 *   data-anim="clip"    image frame opens from a horizontal slit
 *   data-anim="stagger" children fade up in turn (counters inside start with them)
 *   data-anim="metric"  rule draws across, then the row fades in and counts up
 *   data-anim="card"    showroom card: image wipes up, text follows
 *   data-parallax="n"   drifts ±n% while its parent crosses the viewport (tablet and up)
 *   data-count="x"      counts from 0 to x when revealed (data-decimals for decimals)
 * Plus two scenes: the pinned cinematic showcase and the innovation image switcher.
 * Lenis is created and synced with ScrollTrigger in animations.js.
 */
(function () {
  "use strict";

  const EASE = "power4.out";

  function splitWords(el) {
    const text = el.textContent.trim().replace(/\s+/g, " ");
    el.setAttribute("aria-label", text);
    el.textContent = "";
    text.split(" ").forEach((word, i) => {
      if (i) el.append(" ");
      const mask = document.createElement("span");
      mask.className = "mask-line";
      mask.setAttribute("aria-hidden", "true");
      const inner = document.createElement("span");
      inner.className = "mask-word";
      inner.textContent = word;
      mask.append(inner);
      el.append(mask);
    });
    return el.querySelectorAll(".mask-word");
  }

  function countUp(gsap, el, delay) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const state = { v: 0 };
    const render = () => {
      el.textContent = decimals ? state.v.toFixed(decimals) : Math.round(state.v).toLocaleString("en-US");
    };
    render();
    gsap.to(state, { v: target, duration: 1.8, delay, ease: "power3.out", onUpdate: render });
  }

  const once = (el, start = "top 85%") => ({ trigger: el, start, once: true });

  const REVEALS = {
    words(gsap, el) {
      gsap.from(splitWords(el), { yPercent: 115, duration: 1.15, ease: EASE, stagger: 0.07, scrollTrigger: once(el) });
    },
    fade(gsap, el) {
      gsap.from(el, { y: 28, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: once(el, "top 90%") });
    },
    clip(gsap, el) {
      gsap.fromTo(
        el,
        { clipPath: "inset(46% 0% 46% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut", scrollTrigger: once(el, "top 80%") }
      );
    },
    stagger(gsap, el) {
      const items = [...el.children];
      gsap.from(items, {
        y: 30,
        autoAlpha: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.18,
        scrollTrigger: {
          ...once(el, "top 88%"),
          onEnter: () => items.forEach((item, i) => item.querySelectorAll("[data-count]").forEach((c) => countUp(gsap, c, i * 0.18))),
        },
      });
    },
    metric(gsap, el) {
      const counters = el.querySelectorAll("[data-count]");
      gsap
        .timeline({ scrollTrigger: { ...once(el, "top 82%"), onEnter: () => counters.forEach((c) => countUp(gsap, c, 0.3)) } })
        .from(el.querySelector(".metric-rule"), { scaleX: 0, duration: 1.1, ease: "expo.inOut" })
        .from(el.querySelectorAll(".metric-index, .metric-value, .metric-label"), { y: 24, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.1 }, 0.3);
    },
    card(gsap, el) {
      gsap
        .timeline({ scrollTrigger: once(el, "top 85%") })
        .fromTo(el.querySelector(".model-media"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "expo.out" })
        .from(el.querySelector(".model-body").children, { y: 20, autoAlpha: 0, duration: 0.8, ease: "power3.out", stagger: 0.08 }, 0.35);
    },
  };

  /** Pinned on tablet and up: the frame opens to full bleed, the lines arrive at set points. */
  function initShowcase(gsap) {
    const section = document.getElementById("cinematic-showcase");
    if (!section) return;
    const frame = section.querySelector(".showcase-frame");
    const img = section.querySelector(".showcase-img");
    const lines = section.querySelectorAll(".showcase-line");

    gsap.matchMedia().add(
      { desktop: "(min-width: 768px)", mobile: "(max-width: 767px)" },
      (ctx) => {
        if (ctx.conditions.mobile) {
          gsap.from(lines, { y: 30, autoAlpha: 0, duration: 1, ease: "power3.out", stagger: 0.15, scrollTrigger: once(section, "top 60%") });
          return;
        }
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: section, start: "top top", end: "+=140%", pin: true, scrub: 1 },
          })
          .fromTo(frame, { clipPath: "inset(16% 20% 16% 20% round 6px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1 }, 0)
          .fromTo(img, { scale: 1.3 }, { scale: 1, duration: 1.4 }, 0)
          .from(lines[0], { autoAlpha: 0, y: 30, duration: 0.2 }, 0.45)
          .from(lines[1], { autoAlpha: 0, y: 50, duration: 0.25 }, 0.6)
          .from(lines[2], { autoAlpha: 0, y: 50, duration: 0.25 }, 0.8)
          .from(lines[3], { autoAlpha: 0, y: 30, duration: 0.25 }, 1.0);
      }
    );
  }

  /** The concept nearest the middle of the screen is active: its bar fills and the sticky frame shows its image. */
  function initInnovation(ScrollTrigger) {
    const items = document.querySelectorAll("[data-innov]");
    const imgs = document.querySelectorAll("#electric-innovation .innov-img");
    const readout = document.querySelector("#electric-innovation .innov-readout-num");
    if (!items.length) return;

    const activate = (idx) => {
      items.forEach((item, i) => item.classList.toggle("is-active", i === idx));
      imgs.forEach((img, i) => img.classList.toggle("is-active", i === idx));
      if (readout) readout.textContent = String(idx + 1).padStart(2, "0");
    };
    activate(0);
    items.forEach((item, i) => {
      ScrollTrigger.create({
        trigger: item,
        start: "top 60%",
        end: "bottom 60%",
        onToggle: (self) => self.isActive && activate(i),
      });
    });
  }

  function init() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The showcase pin goes first: triggers further down must be measured with its pin spacing in place.
    if (!reduced) initShowcase(gsap);
    initInnovation(ScrollTrigger); // also drives the progress bars, so it runs with reduced motion too
    if (reduced) return;

    document.querySelectorAll("[data-anim]").forEach((el) => {
      const reveal = REVEALS[el.dataset.anim];
      if (reveal) reveal(gsap, el);
    });

    gsap.matchMedia().add("(min-width: 768px)", () => {
      document.querySelectorAll("[data-parallax]").forEach((el) => {
        const n = parseFloat(el.dataset.parallax) || 8;
        gsap.fromTo(
          el,
          { yPercent: -n },
          { yPercent: n, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } }
        );
      });
    });
  }

  window.VELORE = window.VELORE || {};
  window.VELORE.Sections = { init };
})();
