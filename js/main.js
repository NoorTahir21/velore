/**
 * VELORÉ — Application Entry Point
 */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const V = window.VELORE || {};

    if (V.Animations) V.Animations.init(); // creates Lenis, which the hero intro pauses
    if (V.Hero) V.Hero.init();
    if (V.Sections) V.Sections.init(); // after the hero, so its pin spacing exists first
    if (V.Configurator) V.Configurator.init();
    if (V.Navigation) V.Navigation.init();
    if (V.Enquiry) V.Enquiry.init();

    // Ensure ScrollTrigger positions recalculate accurately once webfonts/images settle
    window.addEventListener("load", () => {
      if (window.ScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
    });
  });
})();
