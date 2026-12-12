/**
 * app.js — Warm Apron v2
 *
 * Responsibilities:
 *  1. Analytics initialisation (Clarity + GA4) from config
 *  2. Config hydration (announcement, FSSAI, hours, social, UPI, About)
 *  3. Navigation: desktop dropdown, mobile slide-in drawer, /design flag gating
 *  4. Home page: featured cake selector + WhatsApp pre-fill, catalog grids
 *  5. Order form: 48 h + daily cut-off IST block, URL pre-fill, gift toggle,
 *     Apps Script POST + WhatsApp pre-fill
 *  6. Design page: flag guard, concept API POST, WhatsApp handoff
 *
 * No external dependencies. Requires config.js loaded before this file.
 */

(function () {
  "use strict";

  /* ── Helpers ────────────────────────────────────────────── */

  /**
   * Returns the minimum allowed order date as a Date object (midnight local).
   * Logic:
   *   - Minimum is always cutoffHours from now.
   *   - If the current IST hour >= dailyCutoffHour, push one extra day.
   */
  function getMinOrderDate() {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const nowIST = new Date(now.getTime() + istOffset - now.getTimezoneOffset() * 60000);

    const minMs = now.getTime() + CONFIG.cutoffHours * 60 * 60 * 1000;
    const minDate = new Date(minMs);

    if (CONFIG.dailyCutoffHour != null && nowIST.getHours() >= CONFIG.dailyCutoffHour) {
      minDate.setDate(minDate.getDate() + 1);
    }

    minDate.setHours(0, 0, 0, 0);
    return minDate;
  }

  /** Format Date -> YYYY-MM-DD (for <input type="date"> min attribute) */
  function toDateInputValue(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  /** Format Date -> DD / MM / YYYY for display */
  function toDisplayDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${d} / ${m} / ${y}`;
  }

  /** Format 24h integer -> readable 12h string (e.g. 18 -> "6 PM") */
  function formatHour12(hour24) {
    const h = Number(hour24);
    if (Number.isNaN(h)) return "6 PM";
    if (h === 0) return "12 AM";
    if (h === 12) return "12 PM";
    return h > 12 ? `${h - 12} PM` : `${h} AM`;
  }

  /** Decode the stored WhatsApp number (kept out of the HTML to reduce scraping) */
  function waNumber() {
    try { return atob(CONFIG.waEnc || ""); } catch (e) { return ""; }
  }

  /** Open WhatsApp in a new tab with an optional pre-filled message */
  function openWhatsApp(message) {
    const base = `https://wa.me/${waNumber()}`;
    const url = message ? `${base}?text=${encodeURIComponent(message)}` : base;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  /** Build the WhatsApp order summary string from form data */
  function buildWhatsAppMessage(data) {
    const lines = [
      "Hi Anjali! I'd like to place an order on Warm Apron.",
      "",
      `Occasion: ${data.occasion || "—"}`,
      `Date needed: ${data.dateNeeded || "—"}`,
      `Servings / size: ${data.servings || "—"}`,
      `Flavour: ${data.flavour || "—"}`,
      `Design: ${data.design || "—"}`,
    ];

    if (data.designIdea) {
      lines.push(`Customisation: ${data.designIdea}`);
    }

    // Reference: prefer the link; if no link but a file was selected, tell Anjali to expect a photo
    if (data.refLink) {
      lines.push(`Reference: ${data.refLink}`);
    } else if (data.hasRefImage) {
      lines.push("Reference: I will attach a photo in this chat");
    }

    lines.push(`Pickup / delivery: ${data.delivery || "—"}`);

    if (data.isGift) {
      lines.push("");
      lines.push("This is a gift:");
      lines.push(`  Receiver name: ${data.giftReceiverName || "—"}`);
      lines.push(`  Receiver phone: ${data.giftReceiverPhone || "—"}`);
      if (data.giftMessage) lines.push(`  Message: "${data.giftMessage}"`);
    }

    lines.push("");
    lines.push(`My name: ${data.customerName || "—"}`);
    lines.push(`My phone: ${data.customerPhone || "—"}`);

    return lines.join("\n");
  }

  /** Show a named status block on the order form */
  function showFormStatus(type, message) {
    const el = document.getElementById("form-status");
    if (!el) return;
    el.className = `form-status form-status--${type}`;
    el.textContent = message;
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ── Analytics initialisation ───────────────────────────── */

  function initAnalytics() {
    // Microsoft Clarity
    if (CONFIG.clarityProjectId && CONFIG.clarityProjectId !== "TODO_CLARITY_ID") {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1;
        t.src = "https://www.clarity.ms/tag/" + i;
        y = l.getElementsByTagName(r)[0];
        y.parentNode.insertBefore(t, y);
      })(window, document, "clarity", "script", CONFIG.clarityProjectId);
    }

    // Google Analytics 4
    if (CONFIG.ga4MeasurementId && CONFIG.ga4MeasurementId !== "G-XXXXXXXXXX") {
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4MeasurementId}`;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      function gtag() { window.dataLayer.push(arguments); }
      window.gtag = gtag;
      gtag("js", new Date());
      gtag("config", CONFIG.ga4MeasurementId);
    }
  }

  /* ── Config hydration ───────────────────────────────────── */

  function hydrateConfigBindings() {
    const announcementEl = document.getElementById("announcement-text");
    if (announcementEl && CONFIG.announcement) {
      announcementEl.textContent = CONFIG.announcement;
    }

    document.querySelectorAll("#footer-fssai, #fssai-display").forEach(function (el) {
      el.textContent = CONFIG.fssaiNumber;
    });

    const yearEl = document.getElementById("footer-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    document.querySelectorAll(".js-whatsapp-link").forEach(function (link) {
      // Number is not in the HTML: build the link only when the visitor taps it
      link.setAttribute("href", "#whatsapp");
      link.addEventListener("click", function (e) {
        e.preventDefault();
        openWhatsApp("");
      });
    });

    if (CONFIG.social) {
      const igHandle = document.getElementById("instagram-handle-display");
      if (igHandle && CONFIG.social.instagramHandle) {
        igHandle.textContent = CONFIG.social.instagramHandle;
      }
      ["visit-instagram-link", "footer-instagram-link"].forEach(function (id) {
        const el = document.getElementById(id);
        if (el && CONFIG.social.instagramUrl) el.href = CONFIG.social.instagramUrl;
      });
      const fbEl = document.getElementById("footer-facebook-link");
      if (fbEl) {
        if (CONFIG.social.facebookUrl) {
          fbEl.href = CONFIG.social.facebookUrl;
        } else {
          fbEl.style.display = "none";
        }
      }
    }

    const cutoffText = formatHour12(CONFIG.dailyCutoffHour);
    ["cutoff-hour-display", "order-cutoff-hour-display"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.textContent = cutoffText;
    });

    if (CONFIG.hours) {
      const hoursEl = document.getElementById("contact-hours");
      if (hoursEl) {
        hoursEl.textContent = `${CONFIG.hours.days}, ${CONFIG.hours.timings}. Closed: ${CONFIG.hours.closedOn}.`;
      }
      const pickupEl = document.getElementById("visit-pickup-area");
      if (pickupEl && CONFIG.hours.pickupArea) {
        pickupEl.textContent = CONFIG.hours.pickupArea;
      }
    }

    const deliveryAreasEl = document.getElementById("visit-delivery-areas");
    if (deliveryAreasEl && CONFIG.deliveryAreas && CONFIG.deliveryAreas.length) {
      const areas = CONFIG.deliveryAreas.filter(function (a) {
        return !a.toLowerCase().startsWith("pickup");
      });
      if (areas.length) {
        const names = areas.map(function (a) { return a.replace(/^Delivery on request:\s*/i, ""); });
        deliveryAreasEl.textContent = `Delivery on request (extra, not in the price): ${names.join(", ")}. We book a rider and tell you the cost on WhatsApp.`;
      }
    }

    // UPI ID & QR image (render real <img> only when upiQrReady === true)
    ["upi-id-display", "order-upi-display"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.textContent = CONFIG.upiId;
    });

    if (CONFIG.upiQrReady && CONFIG.upiQrImagePath) {
      ["home-upi-qr", "order-upi-qr"].forEach(function (id) {
        const box = document.getElementById(id);
        if (!box) return;
        box.innerHTML = "";
        const img = document.createElement("img");
        img.src = CONFIG.upiQrImagePath;
        img.alt = "Warm Apron UPI QR code";
        box.appendChild(img);
      });
    }

    // About Anjali
    if (CONFIG.about) {
      const h = document.getElementById("about-heading");
      const b1 = document.getElementById("about-bio-1");
      const b2 = document.getElementById("about-bio-2");
      const photoSlot = document.getElementById("about-photo-slot");

      if (h && CONFIG.about.heading) h.textContent = CONFIG.about.heading;
      if (b1 && CONFIG.about.bio1) b1.textContent = CONFIG.about.bio1;
      if (b2 && CONFIG.about.bio2) b2.textContent = CONFIG.about.bio2;

      if (photoSlot && CONFIG.about.photo) {
        photoSlot.innerHTML = "";
        const tile = document.createElement("div");
        tile.className = "photo-tile";
        const img = document.createElement("img");
        img.src = CONFIG.about.photo;
        img.alt = CONFIG.about.photoAlt || "Anjali in the Warm Apron home kitchen";
        tile.appendChild(img);
        photoSlot.appendChild(tile);
      }
    }

    // Order page pricing/delivery hints if populated in config.js
    if (CONFIG.prices) {
      const delHint = document.getElementById("delivery-charge-hint");
      if (delHint && CONFIG.prices.deliveryCharge) {
        delHint.textContent = `Delivery charge: ${CONFIG.prices.deliveryCharge}. Pickup from our Warje kitchen is free.`;
      }
      const advNote = document.getElementById("order-advance-note");
      if (advNote && CONFIG.prices.advancePercent !== null) {
        advNote.innerHTML =
          `After Anjali confirms on WhatsApp, scan the QR below or use the UPI ID ` +
          `to send the <strong>${CONFIG.prices.advancePercent}% advance</strong>. ` +
          `<strong>Do not pay before confirmation.</strong>`;
      }
    }
  }

  /* ── Navigation, dropdown & mobile drawer ───────────────── */

  function initNav() {
    // Flag-gate /design links and home banner
    if (!CONFIG.features.designPage) {
      ["nav-design-link", "mobile-nav-design-link", "home-design-banner"].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
      });
    }

    // Desktop ORDER dropdown click + keyboard toggle
    const dropdown = document.getElementById("nav-order-dropdown");
    if (dropdown) {
      const btn = dropdown.querySelector(".site-nav__dropdown-btn");
      if (btn) {
        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          const isOpen = dropdown.classList.toggle("open");
          btn.setAttribute("aria-expanded", String(isOpen));
        });

        document.addEventListener("click", function (e) {
          if (!dropdown.contains(e.target)) {
            dropdown.classList.remove("open");
            btn.setAttribute("aria-expanded", "false");
          }
        });

        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && dropdown.classList.contains("open")) {
            dropdown.classList.remove("open");
            btn.setAttribute("aria-expanded", "false");
            btn.focus();
          }
        });
      }
    }

    // Mobile slide-in drawer
    const openBtn = document.getElementById("drawer-open-btn");
    const closeBtn = document.getElementById("drawer-close-btn");
    const drawer = document.getElementById("mobile-drawer");
    const backdrop = document.getElementById("drawer-backdrop");

    if (!openBtn || !drawer || !backdrop) return;

    function setDrawer(open) {
      drawer.classList.toggle("open", open);
      backdrop.classList.toggle("open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      backdrop.setAttribute("aria-hidden", String(!open));
      openBtn.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
      if (open && closeBtn) {
        closeBtn.focus();
      } else if (!open) {
        openBtn.focus();
      }
    }

    openBtn.addEventListener("click", function () { setDrawer(true); });
    if (closeBtn) closeBtn.addEventListener("click", function () { setDrawer(false); });
    backdrop.addEventListener("click", function () { setDrawer(false); });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        drawer.classList.remove("open");
        backdrop.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true");
        backdrop.setAttribute("aria-hidden", "true");
        openBtn.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("open")) {
        setDrawer(false);
      }
    });
  }

  /* ── Featured cake block (Home) ─────────────────────────── */

  function initFeaturedCake() {
    const form = document.getElementById("featured-order-form");
    if (!form || !CONFIG.featuredCake) return;

    const fc = CONFIG.featuredCake;
    const titleEl = document.getElementById("featured-cake-title");
    const noticeEl = document.getElementById("featured-cake-notice");
    const priceEl = document.getElementById("featured-cake-price");
    const mainSlot = document.getElementById("featured-main-slot");
    const thumbsWrap = document.getElementById("featured-thumbs");

    if (titleEl) titleEl.textContent = fc.title;
    if (noticeEl) noticeEl.textContent = fc.notice;
    if (priceEl) priceEl.textContent = fc.priceLabel;

    function renderMainSlot(thumb) {
      if (!mainSlot) return;
      mainSlot.innerHTML = "";
      if (thumb && thumb.photo) {
        const img = document.createElement("img");
        img.src = thumb.photo;
        img.alt = `${fc.title} — ${thumb.label}`;
        mainSlot.appendChild(img);
      } else {
        const t = document.createElement("span");
        t.className = "photo-tile__title";
        t.textContent = fc.title;
        const c = document.createElement("span");
        c.className = "photo-tile__caption";
        c.textContent = thumb ? `Photo coming soon · ${thumb.label}` : "Photo coming soon";
        mainSlot.appendChild(t);
        mainSlot.appendChild(c);
      }
    }

    if (thumbsWrap && fc.thumbnails && fc.thumbnails.length) {
      thumbsWrap.innerHTML = "";
      fc.thumbnails.forEach(function (thumb, idx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "featured__thumb" + (idx === 0 ? " active" : "");
        btn.setAttribute("aria-label", `View ${thumb.label}`);

        if (thumb.photo) {
          const img = document.createElement("img");
          img.src = thumb.photo;
          img.alt = thumb.label;
          btn.appendChild(img);
        } else {
          btn.textContent = thumb.label;
        }

        btn.addEventListener("click", function () {
          thumbsWrap.querySelectorAll(".featured__thumb").forEach(function (b) {
            b.classList.remove("active");
          });
          btn.classList.add("active");
          renderMainSlot(thumb);
        });

        thumbsWrap.appendChild(btn);
      });
      renderMainSlot(fc.thumbnails[0]);
    }

    // Populate Size & Flavour selects
    const sizeSelect = document.getElementById("featured-size");
    if (sizeSelect && CONFIG.servingOptions) {
      CONFIG.servingOptions.forEach(function (s) {
        const opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        sizeSelect.appendChild(opt);
      });
    }

    const flavourSelect = document.getElementById("featured-flavour");
    if (flavourSelect && CONFIG.flavours) {
      CONFIG.flavours.forEach(function (f) {
        var name = (typeof f === "object") ? f.name : f;
        const opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        flavourSelect.appendChild(opt);
      });
      // The featured cake is the pineapple cake: preselect its flavour
      var defFlav = CONFIG.featuredCake && CONFIG.featuredCake.defaultFlavour;
      if (defFlav) {
        Array.prototype.forEach.call(flavourSelect.options, function (o, idx) {
          if (o.value === defFlav || o.textContent === defFlav) flavourSelect.selectedIndex = idx;
        });
      }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const size = sizeSelect ? sizeSelect.value : "";
      const flavour = flavourSelect ? flavourSelect.value : "";
      const msgText = document.getElementById("featured-message")
        ? document.getElementById("featured-message").value.trim()
        : "";

      const lines = [
        `Hi Anjali! I'd like to enquire about ${fc.title} on Warm Apron.`,
        "",
        `Size: ${size || "—"}`,
        `Flavour: ${flavour || "—"}`,
        `Message on cake: ${msgText || "None"}`,
        "",
        "Please confirm availability (usually 24h notice) and pricing.",
      ];
      openWhatsApp(lines.join("\n"));
    });
  }

  /* ── Catalog Grids (Home) ───────────────────────────────── */

  function renderCatalogGrid(containerId, items) {
    const grid = document.getElementById(containerId);
    if (!grid || !items || !items.length) return;

    grid.innerHTML = "";
    items.forEach(function (item) {
      const card = document.createElement("a");
      card.className = "product-card";
      card.href = `order.html?cake=${encodeURIComponent(item.name)}`;

      const tile = document.createElement("div");
      tile.className = "photo-tile product-card__media";

      if (item.photo) {
        const img = document.createElement("img");
        img.src = item.photo;
        img.alt = item.name;
        tile.appendChild(img);
      } else {
        tile.setAttribute("role", "img");
        tile.setAttribute("aria-label", `${item.name} — photo coming soon`);

        const titleSpan = document.createElement("span");
        titleSpan.className = "photo-tile__title";
        titleSpan.textContent = item.name;

        const capSpan = document.createElement("span");
        capSpan.className = "photo-tile__caption";
        capSpan.textContent = "Photo coming soon";

        tile.appendChild(titleSpan);
        tile.appendChild(capSpan);
      }

      const nameP = document.createElement("p");
      nameP.className = "product-card__name";
      nameP.textContent = item.name;

      card.appendChild(tile);
      card.appendChild(nameP);

      // Only show a price label when explicitly provided (simple-tier items have 'From ₹500';
      // specials and enquiry-only items have no priceLabel and get no price line at all).
      if (item.priceLabel) {
        const priceP = document.createElement("p");
        priceP.className = "product-card__price";
        priceP.textContent = item.priceLabel;
        card.appendChild(priceP);
      }

      grid.appendChild(card);
    });
  }

  function initCatalogGrids() {
    if (!CONFIG.catalog) return;
    if (!(CONFIG.features && CONFIG.features.sculptedCakes)) {
      // Signature cakes not launched yet: keep the section as a teaser, hide the empty product grid
      const grid = document.getElementById("grid-custom-5day");
      if (grid) grid.remove();
    }
    renderCatalogGrid("grid-ready-48h", CONFIG.catalog.ready48h);
    renderCatalogGrid("grid-custom-5day", CONFIG.catalog.custom5day);

    // Specials grid — hide the section if array is empty
    var specials = CONFIG.catalog.specials;
    var specialsSection = document.getElementById("specials-section");
    if (!specials || !specials.length) {
      if (specialsSection) specialsSection.style.display = "none";
    } else {
      renderCatalogGrid("grid-specials", specials);
    }
  }

  /* ── Home page: menu lead-time tabs (kept from v1) ──────── */

  function initMenuTabs() {
    const tabs = document.querySelectorAll(".lead-time-tab");
    const panels = document.querySelectorAll(".menu-panel");
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        const target = tab.dataset.tab;

        tabs.forEach(function (t) { t.classList.remove("active"); });
        panels.forEach(function (p) { p.classList.remove("active"); });

        tab.classList.add("active");
        const panel = document.getElementById("menu-panel-" + target);
        if (panel) panel.classList.add("active");
      });
    });
  }

  /* ── Design picker (Order form) ─────────────────────────── */

  /**
   * Build the design picker grid from CONFIG.catalog.ready48h plus a "My own idea" card.
   * Cards use role=radio semantics (the grid is role=radiogroup).
   * Selecting a card: highlights it, shows preview panel, writes name to hidden input.
   * ?cake=<name> in the URL pre-selects a card on page load.
   */
  function initDesignPicker() {
    const grid = document.getElementById("design-picker-grid");
    if (!grid) return;

    const hiddenInput = document.getElementById("design-selected");
    const preview     = document.getElementById("design-preview");
    const previewImg  = document.getElementById("design-preview-img");
    const previewName = document.getElementById("design-preview-name");

    const items = (CONFIG.catalog && CONFIG.catalog.ready48h) ? CONFIG.catalog.ready48h : [];
    const specials = (CONFIG.catalog && CONFIG.catalog.specials) ? CONFIG.catalog.specials : [];
    const ownIdea = { name: "My own idea / reference", photo: null };
    const allItems = items.concat(specials).concat([ownIdea]);

    const params    = new URLSearchParams(window.location.search);
    const cakeParam = params.get("cake");

    function selectCard(card, item) {
      // Deselect all
      grid.querySelectorAll(".design-card").forEach(function (c) {
        c.classList.remove("design-card--selected");
        c.setAttribute("aria-checked", "false");
        c.setAttribute("tabindex", "-1");
      });

      card.classList.add("design-card--selected");
      card.setAttribute("aria-checked", "true");
      card.setAttribute("tabindex", "0");

      if (hiddenInput) hiddenInput.value = item.name;

      // Show preview panel
      if (preview) {
        if (item.photo) {
          previewImg.src = item.photo;
          previewImg.alt = item.name;
          previewImg.hidden = false;
        } else {
          previewImg.hidden = true;
          previewImg.src = "";
          previewImg.alt = "";
        }
        if (previewName) previewName.textContent = item.name;
        preview.hidden = false;
      }
    }

    allItems.forEach(function (item, idx) {
      const card = document.createElement("div");
      card.className = "design-card";
      card.setAttribute("role", "radio");
      card.setAttribute("aria-checked", "false");
      card.setAttribute("tabindex", idx === 0 ? "0" : "-1");
      card.setAttribute("aria-label", item.name);

      if (item.photo) {
        const img = document.createElement("img");
        img.src  = item.photo;
        img.alt  = item.name;
        img.className = "design-card__img";
        card.appendChild(img);
      } else {
        // "My own idea" placeholder
        const placeholder = document.createElement("div");
        placeholder.className = "design-card__placeholder";
        placeholder.setAttribute("aria-hidden", "true");
        placeholder.innerHTML =
          '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>';
        card.appendChild(placeholder);
      }

      const label = document.createElement("span");
      label.className = "design-card__label";
      label.textContent = item.name;
      card.appendChild(label);

      // Click
      card.addEventListener("click", function () {
        selectCard(card, item);
        card.focus();
      });

      // Keyboard: Space/Enter to select, arrows to move focus
      card.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          selectCard(card, item);
        }
        const cards = Array.from(grid.querySelectorAll(".design-card"));
        const i = cards.indexOf(card);
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = cards[(i + 1) % cards.length];
          next.focus();
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const prev = cards[(i - 1 + cards.length) % cards.length];
          prev.focus();
        }
      });

      grid.appendChild(card);

      // Pre-select from URL param
      if (cakeParam && item.name.toLowerCase() === cakeParam.toLowerCase()) {
        selectCard(card, item);
      }
    });
  }

  /* ── Order form (keep all v1 behaviour) ─────────────────── */

  function initOrderForm() {
    const form = document.getElementById("order-form");
    if (!form) return;

    // ── Design picker
    initDesignPicker();

    // ── Populate flavour dropdown from {name, tier} objects
    const flavourSelect = document.getElementById("flavour");
    if (flavourSelect && CONFIG.flavours && CONFIG.flavours.length) {
      const simpleGroup = document.createElement("optgroup");
      simpleGroup.label = "Simple flavours (½ kg ₹500 / 1 kg ₹1,000)";

      const premiumGroup = document.createElement("optgroup");
      premiumGroup.label = "Premium flavours (½ kg ₹650 / 1 kg ₹1,300)";

      const cheesecakeGroup = document.createElement("optgroup");
      cheesecakeGroup.label = "Cheesecake (6 inch ₹1,400)";

      const enquiryGroup = document.createElement("optgroup");
      enquiryGroup.label = "Price on enquiry";

      CONFIG.flavours.forEach(function (f) {
        var name = (typeof f === "object") ? f.name : f;
        var tier = (typeof f === "object") ? f.tier : null;

        const opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;

        if (tier === "simple") {
          simpleGroup.appendChild(opt);
        } else if (tier === "premium") {
          premiumGroup.appendChild(opt);
        } else if (tier === "cheesecake") {
          cheesecakeGroup.appendChild(opt);
        } else {
          // tier === 'enquiry' or null
          enquiryGroup.appendChild(opt);
        }
      });

      if (simpleGroup.children.length)    flavourSelect.appendChild(simpleGroup);
      if (premiumGroup.children.length)   flavourSelect.appendChild(premiumGroup);
      if (cheesecakeGroup.children.length) flavourSelect.appendChild(cheesecakeGroup);
      if (enquiryGroup.children.length)   flavourSelect.appendChild(enquiryGroup);
    }

    // ── Auto-select 6 inch cheesecake size when a cheesecake flavour is chosen
    const servingsSelect = document.getElementById("servings");
    if (flavourSelect && servingsSelect) {
      flavourSelect.addEventListener("change", function () {
        var selectedFlavour = flavourSelect.value;
        var selectedTier = null;
        if (CONFIG.flavours) {
          for (var fi = 0; fi < CONFIG.flavours.length; fi++) {
            var entry = CONFIG.flavours[fi];
            if ((typeof entry === "object" ? entry.name : entry) === selectedFlavour) {
              selectedTier = (typeof entry === "object") ? entry.tier : null;
              break;
            }
          }
        }
        if (selectedTier === "cheesecake") {
          // Find the cheesecake size option and select it
          for (var oi = 0; oi < servingsSelect.options.length; oi++) {
            if (servingsSelect.options[oi].value.toLowerCase().indexOf("cheesecake") !== -1) {
              servingsSelect.selectedIndex = oi;
              break;
            }
          }
        }
      });
    }

    // ── Populate serving options dropdown
    if (servingsSelect && CONFIG.servingOptions && CONFIG.servingOptions.length) {
      CONFIG.servingOptions.forEach(function (s) {
        const opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        servingsSelect.appendChild(opt);
      });
    }

    // ── Populate delivery areas dropdown
    const deliverySelect = document.getElementById("delivery-area");
    if (deliverySelect && CONFIG.deliveryAreas && CONFIG.deliveryAreas.length) {
      CONFIG.deliveryAreas.forEach(function (a) {
        const opt = document.createElement("option");
        opt.value = a;
        opt.textContent = a;
        deliverySelect.appendChild(opt);
      });
    }

    // ── Reference image: local thumbnail preview (no upload)
    const refImageInput = document.getElementById("ref-image");
    const refThumbWrap  = document.getElementById("ref-thumb-wrap");
    const refThumb      = document.getElementById("ref-thumb");

    if (refImageInput && refThumbWrap && refThumb) {
      refImageInput.addEventListener("change", function () {
        const file = refImageInput.files && refImageInput.files[0];
        if (file) {
          // Revoke any previous object URL
          if (refThumb._objUrl) {
            URL.revokeObjectURL(refThumb._objUrl);
          }
          var url = URL.createObjectURL(file);
          refThumb._objUrl = url;
          refThumb.src = url;
          refThumbWrap.hidden = false;
        } else {
          refThumbWrap.hidden = true;
          refThumb.src = "";
        }
      });
    }

    // ── Pre-fill from query params (?occasion=... or ?cake=... handled by initDesignPicker)
    const params = new URLSearchParams(window.location.search);
    const occasionParam = params.get("occasion");
    if (occasionParam && form.occasion && !form.occasion.value) {
      form.occasion.value = occasionParam;
    }

    // ── Date cut-off (soft 24h notice)
    const dateInput      = document.getElementById("date-needed");
    const cutoffNotice   = document.getElementById("cutoff-notice");
    const minDateDisplay = document.getElementById("min-date-display");

    if (dateInput) {
      const minDate = getMinOrderDate();
      dateInput.setAttribute("min", toDateInputValue(new Date()));
      if (minDateDisplay) {
        minDateDisplay.textContent = toDisplayDate(minDate);
      }

      dateInput.addEventListener("change", function () {
        const chosen = new Date(dateInput.value + "T00:00:00");
        if (dateInput.value && chosen < minDate) {
          if (cutoffNotice) cutoffNotice.classList.add("visible");
          dateInput.setCustomValidity("");
        } else {
          if (cutoffNotice) cutoffNotice.classList.remove("visible");
          dateInput.setCustomValidity("");
        }
      });
    }

    // ── Gift toggle
    const giftCheckbox = document.getElementById("is-gift");
    const giftFields   = document.getElementById("gift-fields");

    if (giftCheckbox && giftFields) {
      giftCheckbox.addEventListener("change", function () {
        const rName = document.getElementById("gift-receiver-name");
        if (giftCheckbox.checked) {
          giftFields.classList.add("visible");
          if (rName) rName.required = true;
        } else {
          giftFields.classList.remove("visible");
          if (rName) rName.required = false;
        }
      });
    }

    // ── Form submit
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }

      const hasRefImage = !!(refImageInput && refImageInput.files && refImageInput.files[0]);

      const data = {
        occasion:          form.occasion          ? form.occasion.value          : "",
        dateNeeded:        form["date-needed"]    ? form["date-needed"].value    : "",
        servings:          form.servings          ? form.servings.value          : "",
        flavour:           form.flavour           ? form.flavour.value           : "",
        design:            form["design-selected"]? form["design-selected"].value: "",
        designIdea:        form["design-idea"]    ? form["design-idea"].value    : "",
        refLink:           form["ref-link"]       ? form["ref-link"].value       : "",
        hasRefImage:       hasRefImage,
        delivery:          form["delivery-area"]  ? form["delivery-area"].value  : "",
        isGift:            giftCheckbox           ? giftCheckbox.checked         : false,
        giftReceiverName:  form["gift-receiver-name"]  ? form["gift-receiver-name"].value  : "",
        giftReceiverPhone: form["gift-receiver-phone"] ? form["gift-receiver-phone"].value : "",
        giftMessage:       form["gift-message"]   ? form["gift-message"].value   : "",
        customerName:      form["customer-name"]  ? form["customer-name"].value  : "",
        customerPhone:     form["customer-phone"] ? form["customer-phone"].value : "",
        submittedAt:       new Date().toISOString(),
      };

      const scriptUrl = CONFIG.appsScriptUrl;
      const postBody  = JSON.stringify(data);

      fetch(scriptUrl, {
        method:  "POST",
        headers: { "Content-Type": "text/plain" },
        body:    postBody,
      })
        .then(function (res) {
          if (!res.ok) throw new Error("Server error " + res.status);
          return res.json();
        })
        .then(function (json) {
          if (json && json.status === "ok") {
            handleOrderSuccess(data, false);
          } else {
            throw new Error(json && json.error ? json.error : "Unknown error");
          }
        })
        .catch(function (err) {
          console.warn("Apps Script submission failed:", err.message);
          handleOrderSuccess(data, true);
        });
    });
  }

  /* ── Payment helpers ────────────────────────────────────── */

  /**
   * Generate a short order ID: WA-YYMMDD-xxxx
   * e.g. WA-261212-a3f9
   */
  function generateOrderId() {
    var now = new Date();
    var yy = String(now.getFullYear()).slice(-2);
    var mm = String(now.getMonth() + 1).padStart(2, "0");
    var dd = String(now.getDate()).padStart(2, "0");
    var rand = Math.random().toString(36).slice(2, 6).toLowerCase();
    return "WA-" + yy + mm + dd + "-" + rand;
  }

  /**
   * Look up price from CONFIG.prices.tiers based on the servings selection and flavour.
   * Uses the tier ('simple', 'premium', 'cheesecake', 'enquiry', or null) from CONFIG.flavours.
   * Returns a number, or null if the price cannot be determined.
   */
  function lookupPrice(servings, flavour) {
    if (!servings || !flavour) return null;

    var sLower = servings.toLowerCase();

    // "Bigger or tiered" is unknown price
    if (sLower.indexOf("bigger") !== -1 || sLower.indexOf("tiered") !== -1 || sLower.indexOf("ask") !== -1) return null;

    // Find the tier from CONFIG.flavours
    var tier = null;
    if (CONFIG.flavours) {
      for (var fi = 0; fi < CONFIG.flavours.length; fi++) {
        var entry = CONFIG.flavours[fi];
        var entryName = (typeof entry === "object") ? entry.name : entry;
        var entryTier = (typeof entry === "object") ? entry.tier : null;
        if (entryName === flavour) {
          tier = entryTier;
          break;
        }
      }
    }

    // null, 'enquiry' → price unknown
    if (tier === null || tier === "enquiry") return null;

    // Cheesecake: fixed price regardless of size selection
    if (tier === "cheesecake") return 1400;

    var isHalfKg = sLower.indexOf("1/2") !== -1 || sLower.indexOf("0.5") !== -1;
    var isOneKg  = !isHalfKg && (sLower.indexOf("1 kg") !== -1 || sLower.indexOf("1kg") !== -1 || /^1 kg/.test(sLower));

    if (tier === "simple") {
      if (isHalfKg) return 500;
      if (isOneKg)  return 1000;
    }

    if (tier === "premium") {
      if (isHalfKg) return 650;
      if (isOneKg)  return 1300;
    }

    return null;
  }

  /**
   * Round a number up to the nearest multiple of 10.
   */
  function ceilTo10(n) {
    return Math.ceil(n / 10) * 10;
  }

  /**
   * Build the UPI deep-link string.
   * pa = payee address, pn = payee name, am = amount, cu = currency, tn = transaction note.
   */
  function buildUpiLink(upiId, upiName, amount, orderId) {
    return (
      "upi://pay?pa=" + encodeURIComponent(upiId) +
      "&pn=" + encodeURIComponent(upiName || "") +
      "&am=" + encodeURIComponent(String(amount)) +
      "&cu=INR" +
      "&tn=" + encodeURIComponent(orderId)
    );
  }

  /**
   * Render a QR code SVG (using the vendored qrcode-generator) into a container element.
   * Returns the SVG string, or empty string on failure.
   */
  function renderQrSvg(container, text) {
    try {
      var qr = qrcode(0, "M");
      qr.addData(text);
      qr.make();
      var svg = qr.createSvgTag({ cellSize: 4, margin: 8, alt: "UPI QR code — scan to pay advance" });
      container.innerHTML = svg;
      return svg;
    } catch (e) {
      console.warn("QR generation failed:", e);
      container.innerHTML = '<span style="font-size:0.8rem;color:var(--muted)">QR unavailable</span>';
      return "";
    }
  }

  /**
   * Show the confirmation panel below the form with order summary, pricing, and QR.
   */
  function showConfirmationPanel(data, orderId) {
    var panel = document.getElementById("confirmation-panel");
    if (!panel) return;

    var price = lookupPrice(data.servings, data.flavour);
    var advPct = CONFIG.prices && CONFIG.prices.advancePercent ? CONFIG.prices.advancePercent : 50;
    var advanceAmt = price !== null ? ceilTo10(price * advPct / 100) : null;
    var balanceAmt = price !== null ? (price - advanceAmt) : null;
    var upiId = CONFIG.upiId || "";
    var upiName = CONFIG.upiName || CONFIG.businessName || "";
    var isTodoUpi = upiId.indexOf("TODO") !== -1 || !upiId;

    // Populate order ID
    var elOrderId = document.getElementById("conf-order-id");
    if (elOrderId) elOrderId.textContent = orderId;

    // Populate summary fields
    var summaryMap = {
      "conf-occasion":   data.occasion || "—",
      "conf-date":       data.dateNeeded || "—",
      "conf-size":       data.servings || "—",
      "conf-flavour":    data.flavour || "—",
      "conf-design":     data.design || "—",
      "conf-delivery":   data.delivery || "—",
    };
    Object.keys(summaryMap).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = summaryMap[id];
    });

    // Photo-attach note: show only when the customer picked a file
    var photoNote = document.getElementById("conf-photo-note");
    if (photoNote) {
      photoNote.hidden = !data.hasRefImage;
    }

    // Price rows
    var elPrice    = document.getElementById("conf-price");
    var elAdvance  = document.getElementById("conf-advance");
    var elBalance  = document.getElementById("conf-balance");
    var priceRow   = document.getElementById("conf-price-row");
    var priceUnknownRow = document.getElementById("conf-price-unknown-row");

    if (price !== null) {
      if (priceRow) priceRow.style.display = "";
      if (priceUnknownRow) priceUnknownRow.style.display = "none";
      if (elPrice)   elPrice.textContent   = "₹" + price;
      if (elAdvance) elAdvance.textContent = "₹" + advanceAmt + " (" + advPct + "%, rounded up to nearest ₹10)";
      if (elBalance) elBalance.textContent = "₹" + balanceAmt + " at pickup";
    } else {
      if (priceRow) priceRow.style.display = "none";
      if (priceUnknownRow) priceUnknownRow.style.display = "";
    }

    // QR section
    var qrSection      = document.getElementById("conf-qr-section");
    var qrContainer    = document.getElementById("conf-qr-container");
    var upiPayBtn      = document.getElementById("conf-upi-pay-btn");
    var todoUpiNote    = document.getElementById("conf-todo-upi-note");
    var qrPriceUnknown = document.getElementById("conf-qr-price-unknown");
    var qrAmountLabel  = document.getElementById("conf-qr-amount-label");

    // Hide all QR sub-sections first
    if (qrContainer)    qrContainer.style.display   = "none";
    if (upiPayBtn)      upiPayBtn.style.display      = "none";
    if (todoUpiNote)    todoUpiNote.style.display    = "none";
    if (qrPriceUnknown) qrPriceUnknown.style.display = "none";

    if (price === null) {
      // Unknown price: no QR, just a WhatsApp note
      if (qrPriceUnknown) qrPriceUnknown.style.display = "";
    } else if (isTodoUpi) {
      // UPI not configured: show amount + order id + coming-soon note, no QR
      if (todoUpiNote) {
        todoUpiNote.style.display = "";
        var todoAmt = document.getElementById("conf-todo-advance-amount");
        var todoId  = document.getElementById("conf-todo-order-id");
        if (todoAmt) todoAmt.textContent = "₹" + advanceAmt;
        if (todoId)  todoId.textContent  = orderId;
      }
    } else {
      // UPI is real: show QR + Pay button
      var upiLink = buildUpiLink(upiId, upiName, advanceAmt, orderId);

      if (qrContainer) {
        qrContainer.style.display = "";
        renderQrSvg(qrContainer, upiLink);
      }

      if (qrAmountLabel) qrAmountLabel.textContent = "Scan to pay ₹" + advanceAmt + " advance";

      if (upiPayBtn) {
        upiPayBtn.style.display = "";
        upiPayBtn.href = upiLink;
        upiPayBtn.textContent = "Pay ₹" + advanceAmt + " advance with UPI app";
      }
    }

    // Show the panel and scroll to it
    panel.style.display = "";
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleOrderSuccess(data, fallback) {
    // Generate a unique order ID for this submission
    var orderId = generateOrderId();

    if (fallback) {
      showFormStatus(
        "error",
        "The form couldn't reach our server — but no worries! " +
          "We've opened WhatsApp with your order details. " +
          "Send the message to Anjali to confirm."
      );
    } else {
      showFormStatus(
        "success",
        "Your order request is in! Opening WhatsApp now — " +
          "send the message to Anjali to confirm your booking."
      );
    }

    // Show confirmation panel with pricing + QR
    showConfirmationPanel(data, orderId);

    setTimeout(function () {
      openWhatsApp(buildWhatsAppMessage(data));
    }, 800);

    var submitBtn = document.querySelector('#order-form [type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit & Open WhatsApp";
    }
  }

  /* ── Design / AI concept page (keep all v1 behaviour) ───── */

  function initDesignPage() {
    const page = document.getElementById("design-page");
    if (!page) return;

    if (!CONFIG.features.designPage) {
      const hiddenNotice = document.getElementById("design-hidden-notice");
      const conceptForm = document.getElementById("concept-form-wrap");
      if (hiddenNotice) hiddenNotice.style.display = "block";
      if (conceptForm) conceptForm.style.display = "none";
      return;
    }

    const form = document.getElementById("concept-form");
    const loading = document.getElementById("concept-loading");
    const results = document.getElementById("concept-results");
    const resultNote = document.getElementById("concept-note");
    const whatsappBtn = document.getElementById("concept-whatsapp-btn");

    if (!form) return;

    let lastConceptData = null;

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      const idea = form["concept-idea"] ? form["concept-idea"].value.trim() : "";
      const occasion = form["concept-occasion"] ? form["concept-occasion"].value : "";
      const servings = form["concept-servings"] ? form["concept-servings"].value : "";

      if (!idea) return;

      if (loading) loading.classList.add("visible");
      if (results) results.classList.remove("visible");

      const submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Generating…";
      }

      fetch(CONFIG.conceptApiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, occasion, servings }),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("API error " + res.status);
          return res.json();
        })
        .then(function (json) {
          if (loading) loading.classList.remove("visible");
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Generate Concept";
          }

          lastConceptData = json;
          renderConceptResults(json);
        })
        .catch(function (err) {
          if (loading) loading.classList.remove("visible");
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Generate Concept";
          }
          if (results) {
            results.classList.add("visible");
            if (resultNote) {
              resultNote.textContent =
                "Sorry, the concept generator is unavailable right now. " +
                "Please describe your idea to Anjali directly on WhatsApp.";
            }
          }
          console.warn("Concept API error:", err.message);
        });
    });

    if (whatsappBtn) {
      whatsappBtn.addEventListener("click", function () {
        if (!lastConceptData) return;
        const idea = form["concept-idea"] ? form["concept-idea"].value : "";
        const imageLinks = (lastConceptData.images || []).join(", ");
        const msg =
          "Hi Anjali! Here's a cake concept I generated on Warm Apron:\n\n" +
          `Idea: ${idea}\n` +
          `Images: ${imageLinks || "—"}\n` +
          `Note: ${lastConceptData.note || "—"}\n\n` +
          "Can you let me know if this is achievable and the price?";
        openWhatsApp(msg);
      });
    }
  }

  function renderConceptResults(json) {
    const results = document.getElementById("concept-results");
    const resultImages = document.getElementById("concept-images");
    const resultNote = document.getElementById("concept-note");

    if (resultImages) {
      resultImages.innerHTML = "";
      (json.images || []).forEach(function (src) {
        const wrap = document.createElement("div");
        wrap.className = "gallery-item";

        const img = document.createElement("img");
        img.src = src;
        img.alt = "AI-generated cake concept image — design idea, not a photo of our cake";
        img.className = "gallery-item__img";

        const lbl = document.createElement("span");
        lbl.className = "gallery-item__label";
        lbl.textContent = "design idea, not a photo of our cake";

        wrap.appendChild(img);
        wrap.appendChild(lbl);
        resultImages.appendChild(wrap);
      });

      if (!json.images || !json.images.length) {
        resultImages.innerHTML =
          '<p style="color:var(--muted);font-size:0.9rem;">No concept images returned.</p>';
      }
    }

    if (resultNote) {
      resultNote.textContent = json.note || "Anjali will confirm what's achievable.";
    }

    if (results) results.classList.add("visible");
  }

  /* ── Boot ───────────────────────────────────────────────── */

  function boot() {
    initAnalytics();
    hydrateConfigBindings();
    initNav();
    initFeaturedCake();
    initCatalogGrids();
    initMenuTabs();
    initOrderForm();
    initDesignPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

})();

/* ── Launch clean-up: never show raw TODO placeholders to visitors ───────── */
document.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    var fs = document.getElementById("footer-fssai");
    var wrap = document.getElementById("footer-fssai-wrap");
    if (fs && wrap && fs.textContent.indexOf("TODO") === -1) wrap.hidden = false;
    var ig = document.getElementById("instagram-handle-display");
    if (ig && ig.textContent.indexOf("TODO") !== -1) {
      var a = ig.closest("a"); if (a) a.style.display = "none";
    }
    var upi = document.getElementById("upi-id-display");
    if (upi && upi.textContent.indexOf("TODO") !== -1) {
      var blk = upi.closest(".upi-block"); if (blk) blk.style.display = "none";
    }
  }, 0);
});
