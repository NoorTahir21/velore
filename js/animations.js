/**
 * VELORÉ — GSAP, ScrollTrigger & Lenis Animation Choreography
 * Respects prefers-reduced-motion and simplifies timelines on mobile viewports.
 */
(function () {
  "use strict";

  const HERO_SLIDES = [
    {
      kicker: "VELORÉ ONE",
      title: "1,920 HP of Silence →",
      image: "./assets/images/stock-hypercar-concept.jpg",
      href: "#showroom-preview",
    },
    {
      kicker: "VELORÉ GT",
      title: "The Grand Tourer →",
      image: "./assets/images/stock-doors-open-black.jpg",
      href: "#featured-vehicle",
    },
    {
      kicker: "VELORÉ S",
      title: "840 km Executive Tour →",
      image: "./assets/images/stock-white-coupe-studio.jpg",
      href: "#showroom-preview",
    },
  ];

  function initHeroCarousel() {
    const imgEl = document.getElementById("hero-card-img");
    const kickerEl = document.getElementById("hero-card-kicker");
    const titleEl = document.getElementById("hero-card-title");
    const linkEl = document.getElementById("hero-card-link");
    const cardEl = document.getElementById("hero-preview-card");
    const dots = document.querySelectorAll(".hero-dot");

    if (!imgEl || !kickerEl || !titleEl || !dots.length) return;

    let currentIdx = 0;
    let intervalId = null;

    function setSlide(idx) {
      currentIdx = idx;
      const slide = HERO_SLIDES[idx];
      imgEl.src = slide.image;
      imgEl.alt = `${slide.kicker} preview`;
      kickerEl.textContent = slide.kicker;
      titleEl.textContent = slide.title;
      if (linkEl) linkEl.setAttribute("href", slide.href);

      dots.forEach((dot, dIdx) => {
        if (dIdx === idx) {
          dot.classList.remove("w-1.5", "bg-ink/30");
          dot.classList.add("w-5", "bg-ink");
        } else {
          dot.classList.remove("w-5", "bg-ink");
          dot.classList.add("w-1.5", "bg-ink/30");
        }
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx = Number(dot.getAttribute("data-hero-slide"));
        setSlide(idx);
      });
    });

    const startCycle = () => {
      clearInterval(intervalId);
      intervalId = setInterval(() => {
        setSlide((currentIdx + 1) % HERO_SLIDES.length);
      }, 4800);
    };

    if (cardEl) {
      cardEl.addEventListener("mouseenter", () => clearInterval(intervalId));
      cardEl.addEventListener("mouseleave", startCycle);
    }

    startCycle();
  }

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
      initHeroCarousel();
      initLenisAndGSAP();
    },
  };
})();
