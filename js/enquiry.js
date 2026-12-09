/**
 * Enquiry & Specification Drawer Module
 *
 * CONFIGURATION:
 * Replace the placeholder concierge email and WhatsApp number below
 * with the site owner's real contact details.
 */
(function () {
  "use strict";

  const VELORE_CONTACT_CONFIG = {
    // Replace with international format digits only (no +, spaces, or dashes)
    whatsappNumber: "41440000000",
    // Replace with your concierge email inbox
    conciergeEmail: "enquiries@example.com",
  };

  // Published figures (WLTP range where given). Indicative only: check tesla.com for current specifications.
  // Keys stay gt/one/x/s because the page's data-inspect-model attributes use them.
  const VELORE_MODELS = {
    gt: {
      name: "Model S Plaid",
      category: "Performance Sedan",
      image: "./assets/images/tesla-model-s.webp",
      description:
        "The quickest Model S: three motors, 1,020 hp and 0–100 km/h in 2.1 seconds, with room for five.",
      specs: [
        ["Powertrain", "Tri-Motor AWD"],
        ["Maximum Power", "1,020 hp"],
        ["0–100 km/h", "2.1 seconds"],
        ["Range (WLTP)", "Up to 600 km"],
        ["Top Speed", "322 km/h (Track Package)"],
        ["Seating", "5 adults"],
      ],
    },
    one: {
      name: "Model 3",
      category: "Sedan",
      image: "./assets/images/tesla-model-3.jpg",
      description:
        "The redesigned Model 3: a sharper nose, a quieter cabin with ambient lighting, and the longest range in the line-up.",
      specs: [
        ["Powertrain", "Dual-Motor AWD (Long Range)"],
        ["0–100 km/h", "4.4 seconds"],
        ["Range (WLTP)", "Up to 629 km"],
        ["Top Speed", "201 km/h"],
        ["Peak Supercharging", "250 kW"],
        ["Seating", "5 adults"],
      ],
    },
    x: {
      name: "Model X",
      category: "Performance SUV",
      image: "./assets/images/tesla-model-x.jpg",
      description:
        "A full-size SUV with Falcon Wing doors that rise straight up, seating for up to seven and Plaid performance.",
      specs: [
        ["Powertrain", "Tri-Motor AWD (Plaid)"],
        ["Maximum Power", "1,020 hp"],
        ["0–100 km/h", "2.6 seconds"],
        ["Range (WLTP)", "Up to 543 km"],
        ["Towing", "Up to 2,250 kg"],
        ["Seating", "Up to 7"],
      ],
    },
    s: {
      name: "Model Y",
      category: "Compact SUV",
      image: "./assets/images/tesla-model-y.avif",
      description:
        "The compact SUV for everyday life: a high seating position, a large boot and a front trunk, and long range.",
      specs: [
        ["Powertrain", "Dual-Motor AWD (Long Range)"],
        ["0–100 km/h", "5.0 seconds"],
        ["Range (WLTP)", "Up to 533 km"],
        ["Top Speed", "217 km/h"],
        ["Cargo", "Up to 2,138 litres"],
        ["Seating", "5 adults"],
      ],
    },
  };

  function toggleModal(modalEl, panelEl, backdropEl, open) {
    if (!modalEl || !panelEl || !backdropEl) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = window.VELORE && window.VELORE.lenis;

    if (open) {
      modalEl.setAttribute("aria-hidden", "false");
      if (lenis) lenis.stop();
      document.body.style.overflow = "hidden";

      if (window.gsap && !prefersReduced) {
        window.gsap.killTweensOf([backdropEl, panelEl]);
        window.gsap.to(backdropEl, { opacity: 1, duration: 0.35, ease: "power2.out" });
        window.gsap.fromTo(
          panelEl,
          { y: 28, opacity: 0, scale: 0.985 },
          { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }
        );
      } else {
        backdropEl.style.opacity = "1";
        panelEl.style.opacity = "1";
      }
    } else {
      const finishHide = () => {
        modalEl.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
        if (lenis) lenis.start();
      };

      if (window.gsap && !prefersReduced) {
        window.gsap.killTweensOf([backdropEl, panelEl]);
        window.gsap.to(backdropEl, { opacity: 0, duration: 0.25, ease: "power2.in" });
        window.gsap.to(panelEl, {
          y: 16,
          opacity: 0,
          duration: 0.25,
          ease: "power2.in",
          onComplete: finishHide,
        });
      } else {
        backdropEl.style.opacity = "0";
        panelEl.style.opacity = "0";
        finishHide();
      }
    }
  }

  function initSpecDrawer(openEnquiryFn) {
    const drawer = document.getElementById("spec-drawer");
    const panel = document.getElementById("spec-panel");
    const backdrop = document.getElementById("spec-backdrop");
    const closeBtn = document.getElementById("spec-close");
    const prebookBtn = document.getElementById("spec-prebook-btn");
    if (!drawer || !panel || !backdrop) return;

    let currentModelName = "Model S Plaid";

    function openSpec(modelKey) {
      const model = VELORE_MODELS[modelKey] || VELORE_MODELS.gt;
      currentModelName = model.name;

      document.getElementById("spec-drawer-category").textContent = model.category;
      document.getElementById("spec-drawer-title").textContent = model.name;
      const img = document.getElementById("spec-drawer-img");
      img.src = model.image;
      img.alt = model.name;
      document.getElementById("spec-drawer-desc").textContent = model.description;

      const list = document.getElementById("spec-drawer-list");
      list.innerHTML = "";
      model.specs.forEach(([label, val]) => {
        const row = document.createElement("div");
        row.className = "flex items-center justify-between py-3.5";

        const dt = document.createElement("dt");
        dt.className = "text-slate";
        dt.textContent = label;

        const dd = document.createElement("dd");
        dd.className = "text-ink text-right";
        dd.textContent = val;

        row.appendChild(dt);
        row.appendChild(dd);
        list.appendChild(row);
      });

      toggleModal(drawer, panel, backdrop, true);
    }

    function closeSpec() {
      toggleModal(drawer, panel, backdrop, false);
    }

    document.querySelectorAll("[data-inspect-model]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openSpec(btn.getAttribute("data-inspect-model"));
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeSpec);
    backdrop.addEventListener("click", closeSpec);

    if (prebookBtn) {
      prebookBtn.addEventListener("click", () => {
        closeSpec();
        setTimeout(() => openEnquiryFn(currentModelName), 220);
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && drawer.getAttribute("aria-hidden") === "false") {
        closeSpec();
      }
    });
  }

  function initEnquiryModal() {
    const modal = document.getElementById("enquiry-modal");
    const panel = document.getElementById("enquiry-panel");
    const backdrop = document.getElementById("enquiry-backdrop");
    const closeBtn = document.getElementById("enquiry-close");
    const form = document.getElementById("enquiry-form");
    const vehicleSelect = document.getElementById("enquiry-vehicle");
    const confirmation = document.getElementById("enquiry-confirmation");
    const summaryText = document.getElementById("enquiry-summary-text");
    const directLink = document.getElementById("enquiry-direct-link");
    const resetBtn = document.getElementById("enquiry-reset-btn");

    if (!modal || !panel || !backdrop || !form) return { openModal: () => {} };

    let activeChannel = "whatsapp";

    function setFieldError(inputId, message) {
      const input = document.getElementById(inputId);
      const err = document.querySelector(`[data-error-for="${inputId}"]`);
      if (!input || !err) return;

      if (message) {
        err.textContent = message;
        err.classList.remove("hidden");
        input.classList.add("border-electric-red");
      } else {
        err.textContent = "";
        err.classList.add("hidden");
        input.classList.remove("border-electric-red");
      }
    }

    function clearErrors() {
      ["enquiry-name", "enquiry-email", "enquiry-phone", "enquiry-message"].forEach((id) =>
        setFieldError(id, "")
      );
    }

    function openModal(vehicleName) {
      clearErrors();
      form.classList.remove("hidden");
      confirmation.classList.add("hidden");

      if (vehicleName && vehicleSelect) {
        const optionExists = Array.from(vehicleSelect.options).some(
          (opt) => opt.value === vehicleName
        );
        if (optionExists) vehicleSelect.value = vehicleName;
      }

      toggleModal(modal, panel, backdrop, true);

      setTimeout(() => {
        const nameInput = document.getElementById("enquiry-name");
        if (nameInput) nameInput.focus();
      }, 150);
    }

    function closeModal() {
      toggleModal(modal, panel, backdrop, false);
    }

    document.querySelectorAll("[data-open-enquiry]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const model = trigger.getAttribute("data-open-enquiry") || "Model S Plaid";
        openModal(model);
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", closeModal);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal.getAttribute("aria-hidden") === "false") {
        closeModal();
      }
    });

    form.querySelectorAll('button[type="submit"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        activeChannel = btn.getAttribute("data-channel") || "whatsapp";
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        confirmation.classList.add("hidden");
        form.classList.remove("hidden");
      });
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearErrors();

      const vehicle = vehicleSelect.value.trim();
      const fullName = document.getElementById("enquiry-name").value.trim();
      const email = document.getElementById("enquiry-email").value.trim();
      const phone = document.getElementById("enquiry-phone").value.trim();
      const message = document.getElementById("enquiry-message").value.trim();

      let valid = true;

      if (fullName.length < 2) {
        setFieldError("enquiry-name", "Please enter your full name.");
        valid = false;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        setFieldError("enquiry-email", "Please provide a valid email address.");
        valid = false;
      }

      const phoneDigits = phone.replace(/\D/g, "");
      if (phoneDigits.length < 7) {
        setFieldError("enquiry-phone", "Please enter a valid contact number.");
        valid = false;
      }

      if (message.length < 5) {
        setFieldError("enquiry-message", "Please share your enquiry note or desired spec.");
        valid = false;
      }

      if (!valid) return;

      const formattedBody = [
        `Enquiry via unofficial Tesla design concept site`,
        `Model: ${vehicle}`,
        `Name: ${fullName}`,
        `Email: ${email}`,
        `Phone: ${phone}`,
        `Message: ${message}`,
      ].join("\n");

      let dispatchUrl = "";
      if (activeChannel === "email") {
        const subject = encodeURIComponent(`Enquiry — ${vehicle}`);
        const body = encodeURIComponent(formattedBody);
        dispatchUrl = `mailto:${VELORE_CONTACT_CONFIG.conciergeEmail}?subject=${subject}&body=${body}`;
      } else {
        const encodedText = encodeURIComponent(formattedBody);
        dispatchUrl = `https://wa.me/${VELORE_CONTACT_CONFIG.whatsappNumber}?text=${encodedText}`;
      }

      directLink.href = dispatchUrl;
      summaryText.textContent = `Your ${vehicle} enquiry for ${fullName} is ready to send via ${
        activeChannel === "email" ? "Email" : "WhatsApp"
      }. Use the button below if a new window did not open automatically.`;

      form.classList.add("hidden");
      confirmation.classList.remove("hidden");

      window.open(dispatchUrl, "_blank", "noopener,noreferrer");
    });

    return { openModal };
  }

  window.VELORE = window.VELORE || {};
  window.VELORE.Enquiry = {
    init() {
      const { openModal } = initEnquiryModal();
      initSpecDrawer(openModal);
      // Used by the configurator: opens the modal with the model selected and the message prefilled.
      this.open = (vehicleName, message) => {
        openModal(vehicleName);
        const field = document.getElementById("enquiry-message");
        if (field && message) field.value = message;
      };
    },
  };
})();
