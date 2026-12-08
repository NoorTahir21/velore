/**
 * VELORÉ — Navigation Module
 * Handles adaptive light/dark header switching, mobile drawer,
 * Lenis-aware anchor scrolling, and documented placeholder route notices.
 */
(function () {
  "use strict";

  const ROUTE_FALLBACK_TARGETS = {
    "showroom.html": "#showroom-preview",
    "vision.html": "#brand-vision",
    "contact.html": "#final-cta",
  };

  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById("route-toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.remove("opacity-0", "translate-y-4", "pointer-events-none");
    toast.classList.add("opacity-100", "translate-y-0");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("opacity-100", "translate-y-0");
      toast.classList.add("opacity-0", "translate-y-4", "pointer-events-none");
    }, 3600);
  }

  function scrollToTarget(selector) {
    const target = document.querySelector(selector);
    if (!target) return;

    const lenis = window.VELORE && window.VELORE.lenis;
    if (lenis) {
      lenis.scrollTo(target, { offset: -20, duration: 1.15 });
    } else {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function initHeaderContrast() {
    const header = document.getElementById("site-header");
    // The hero is pinned, so "past the hero" means the next section has reached the header.
    const next = document.getElementById("brand-intro");
    if (!header || !next) return;

    const updateHeaderTheme = () => {
      const pastHero = next.getBoundingClientRect().top <= header.offsetHeight;

      if (pastHero) {
        header.classList.remove("is-light");
        header.classList.add("is-dark");
      } else {
        header.classList.remove("is-dark");
        header.classList.add("is-light");
      }
    };

    updateHeaderTheme();
    window.addEventListener("scroll", updateHeaderTheme, { passive: true });
    window.addEventListener("resize", updateHeaderTheme);
  }

  function initMobileMenu() {
    const toggleBtn = document.getElementById("mobile-menu-toggle");
    const closeBtn = document.getElementById("mobile-menu-close");
    const drawer = document.getElementById("mobile-nav");
    if (!toggleBtn || !closeBtn || !drawer) return;

    const links = drawer.querySelectorAll(".mobile-nav-link");
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function openDrawer() {
      drawer.classList.remove("hidden");
      drawer.classList.add("flex");
      drawer.setAttribute("aria-hidden", "false");
      toggleBtn.setAttribute("aria-expanded", "true");

      if (window.VELORE && window.VELORE.lenis) {
        window.VELORE.lenis.stop();
      }
      document.body.style.overflow = "hidden";

      if (window.gsap && !prefersReduced) {
        window.gsap.fromTo(
          drawer,
          { opacity: 0 },
          { opacity: 1, duration: 0.32, ease: "power2.out" }
        );
        window.gsap.fromTo(
          links,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: "power3.out", delay: 0.08 }
        );
      }
    }

    function closeDrawer() {
      const finishClose = () => {
        drawer.classList.add("hidden");
        drawer.classList.remove("flex");
        drawer.setAttribute("aria-hidden", "true");
        toggleBtn.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
        if (window.VELORE && window.VELORE.lenis) {
          window.VELORE.lenis.start();
        }
      };

      if (window.gsap && !prefersReduced) {
        window.gsap.to(drawer, {
          opacity: 0,
          duration: 0.25,
          ease: "power2.in",
          onComplete: finishClose,
        });
      } else {
        finishClose();
      }
    }

    toggleBtn.addEventListener("click", openDrawer);
    closeBtn.addEventListener("click", closeDrawer);

    links.forEach((link) => {
      link.addEventListener("click", () => closeDrawer());
    });

    const drawerCta = drawer.querySelector("[data-open-enquiry]");
    if (drawerCta) {
      drawerCta.addEventListener("click", () => closeDrawer());
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && drawer.getAttribute("aria-hidden") === "false") {
        closeDrawer();
      }
    });
  }

  function initSmoothAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (event) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const targetEl = document.querySelector(href);
        if (!targetEl) return;

        event.preventDefault();
        scrollToTarget(href);
      });
    });

    // Placeholder future multi-page links (showroom.html, vision.html)
    document.querySelectorAll('[data-placeholder-link="true"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        const futureRoute = link.getAttribute("data-future-route") || "upcoming page";
        const fallbackSection = ROUTE_FALLBACK_TARGETS[futureRoute] || "#showroom-preview";
        showToast(
          `Stage 1 Homepage Preview: Dedicated "${futureRoute}" will be built in Stage 2.`
        );
        scrollToTarget(fallbackSection);
      });
    });
  }

  window.VELORE = window.VELORE || {};
  window.VELORE.Navigation = {
    init() {
      initHeaderContrast();
      initMobileMenu();
      initSmoothAnchors();
    },
    scrollToTarget,
    showToast,
  };
})();
