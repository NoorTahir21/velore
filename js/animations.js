/**
 * VELORÉ — GSAP, ScrollTrigger & Lenis Animation Choreography
 * Respects prefers-reduced-motion and simplifies timelines on mobile viewports.
 */
(function () {
  "use strict";

  function initLenisAndGSAP() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    // Initialize Lenis Smooth Scroll when motion is permitted
    if (window.Lenis && !prefersReduced) {
      const lenis = new window.Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.95,
      });

      window.VELORE = window.VELORE || {};
      window.VELORE.lenis = lenis;

      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    if (prefersReduced) {
      // Ensure zero hidden initial states when reduced motion is enabled
      return;
    }

    // Section reveals, counters and parallax live in js/sections.js
  }

  window.VELORE = window.VELORE || {};
  window.VELORE.Animations = {
    init() {
      initLenisAndGSAP();
    },
  };
})();
