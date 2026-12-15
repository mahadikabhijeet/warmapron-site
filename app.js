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

  /* Events only: never pass names, phone numbers or order text. */
  function track(name) {
    if (window.gtag) window.gtag("event", name);
    if (window.clarity) window.clarity("event", name);
  }

  function initAnalytics() {
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest('a[href*="wa.me"], #conf-send-open')) track("whatsapp_click");
    });
    document.querySelectorAll("form").forEach(function (f) { f.setAttribute("data-clarity-mask", "true"); });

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
        img.width = 156;
        img.height = 156;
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
        img.width = 480;
        img.height = 600;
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

  /* ── Pricing & discount helpers ─────────────────────────── */

  function formatInr(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN");
  }

  function computeDiscountPercent(marketPrice, ourPrice) {
    if (!marketPrice || !ourPrice || marketPrice <= ourPrice) return 0;
    return Math.round(((marketPrice - ourPrice) / marketPrice) * 100);
  }

  function getMarketPrice(tier, weight) {
    if (!CONFIG.prices || !CONFIG.prices.market) return null;
    var tierMarket = CONFIG.prices.market[tier];
    if (!tierMarket) return null;
    return typeof tierMarket[weight] === "number" ? tierMarket[weight] : null;
  }

  function getOurTierPrice(tier, weight) {
    // Above 1 kg: same per-kg rate as the 1 kg cake (owner, 2026-12-13)
    if (weight === "onehalf" || weight === "two") {
      var perKg = getOurTierPrice(tier, "full");
      return perKg ? perKg * (weight === "two" ? 2 : 1.5) : null;
    }
    if (CONFIG.prices && Array.isArray(CONFIG.prices.tiers)) {
      for (var i = 0; i < CONFIG.prices.tiers.length; i++) {
        var t = CONFIG.prices.tiers[i];
        if (t.tier === tier && (t.weight === weight || t.weight === "fixed")) {
          return t.price;
        }
      }
    }
    if (tier === "cheesecake") return 1400;
    if (tier === "simple") return weight === "half" ? 500 : (weight === "full" ? 1000 : null);
    if (tier === "premium") return weight === "half" ? 650 : (weight === "full" ? 1300 : null);
    return null;
  }

  function getFlavourTier(flavourName) {
    if (!flavourName || !CONFIG.flavours) return null;
    for (var fi = 0; fi < CONFIG.flavours.length; fi++) {
      var entry = CONFIG.flavours[fi];
      var entryName = (typeof entry === "object") ? entry.name : entry;
      if (entryName === flavourName) {
        return (typeof entry === "object") ? entry.tier : null;
      }
    }
    return null;
  }

  function getSizeWeight(servings) {
    if (!servings) return null;
    var sLower = servings.toLowerCase();
    if (sLower.indexOf("bigger") !== -1 || sLower.indexOf("tiered") !== -1 || sLower.indexOf("ask") !== -1) {
      return null;
    }
    if (/^1\.5 kg/.test(sLower)) return "onehalf";
    if (/^2 kg/.test(sLower)) return "two";
    if (sLower.indexOf("1/2") !== -1 || sLower.indexOf("0.5") !== -1) return "half";
    if (sLower.indexOf("1 kg") !== -1 || sLower.indexOf("1kg") !== -1 || /^1 kg/.test(sLower)) return "full";
    if (sLower.indexOf("cheesecake") !== -1 || sLower.indexOf("6 inch") !== -1) return "fixed";
    return null;
  }

  /* Dearest first: own-priced showpieces, made-to-order, premium, then simple */
  function priceAnchorOrder(list) {
    var rank = function (i) { return i.price ? 0 : i.tier === "custom" ? 1 : i.tier === "premium" ? 2 : 3; };
    return list.map(function (i, n) { return [rank(i), n, i]; })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; })
      .map(function (x) { return x[2]; });
  }

  /* Design tier: 'simple' (plain cake, a few flowers / edge piping), 'premium', or 'custom' (made to order). */
  function findDesign(name) {
    var all = (CONFIG.catalog.ready48h || []).concat(CONFIG.catalog.specials || []);
    for (var i = 0; i < all.length; i++) if (all[i].name === name) return all[i];
    return null;
  }

  function currentDesignName() {
    var el = document.getElementById("design-selected");
    return el ? el.value : "";
  }

  function hasExtras() {
    var idea = document.getElementById("design-idea");
    var link = document.getElementById("ref-link");
    var file = document.getElementById("ref-image");
    return !!((idea && idea.value.trim()) || (link && link.value.trim()) || (file && file.files && file.files.length));
  }

  function lookupPriceDetails(servings, flavour, designName) {
    var design = findDesign(designName === undefined ? currentDesignName() : designName);
    var dTier = design ? design.tier : null;
    // Designs with their own price (e.g. KitKat: premium base + the bars)
    if (design && design.price) {
      var w = getSizeWeight(servings);
      var own = w === "half" || w === "full" ? design.price[w] : null;
      return { price: own, marketPrice: null, discountPct: 0, tier: "premium", weight: w };
    }
    if (dTier === "custom") {
      return { price: null, marketPrice: null, discountPct: 0, tier: "custom", weight: getSizeWeight(servings) };
    }
    if (!servings || !flavour) {
      return { price: null, marketPrice: null, discountPct: 0, tier: getFlavourTier(flavour), weight: getSizeWeight(servings) };
    }

    var tier = getFlavourTier(flavour);
    var weight = getSizeWeight(servings);
    if (tier === "simple" && dTier === "premium") tier = "premium";

    if (tier === null || tier === "enquiry") {
      return { price: null, marketPrice: null, discountPct: 0, tier: tier, weight: weight };
    }

    if (tier === "cheesecake") {
      var ccPrice = getOurTierPrice("cheesecake", "fixed");
      return { price: ccPrice, marketPrice: null, discountPct: 0, tier: tier, weight: "fixed" };
    }

    if (!weight || weight === "fixed") {
      return { price: null, marketPrice: null, discountPct: 0, tier: tier, weight: weight };
    }

    var price = getOurTierPrice(tier, weight);
    var marketPrice = getMarketPrice(tier, weight);
    var discountPct = computeDiscountPercent(marketPrice, price);
    return { price: price, marketPrice: marketPrice, discountPct: discountPct, tier: tier, weight: weight };
  }

  function formatSizeOptionLabel(rawOption) {
    var lower = rawOption.toLowerCase();
    if (lower.indexOf("premium") === -1) return rawOption;

    var weight = getSizeWeight(rawOption);
    if (weight !== "half" && weight !== "full") return rawOption;

    var ours = getOurTierPrice("premium", weight);
    var market = getMarketPrice("premium", weight);
    var pct = computeDiscountPercent(market, ours);
    if (!market || !pct) return rawOption;

    return rawOption;
  }

  function populateSizeSelect(sizeSelect) {
    if (!sizeSelect || !CONFIG.servingOptions) return;
    CONFIG.servingOptions.forEach(function (s) {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = formatSizeOptionLabel(s);
      sizeSelect.appendChild(opt);
    });
  }

  function populateFlavourSelect(flavourSelect) {
    if (!flavourSelect || !CONFIG.flavours || !CONFIG.flavours.length) return;

    var sHalf = getOurTierPrice("simple", "half") || 500;
    var sFull = getOurTierPrice("simple", "full") || 1000;
    var pHalf = getOurTierPrice("premium", "half") || 650;
    var pFull = getOurTierPrice("premium", "full") || 1300;
    var pHalfMkt = getMarketPrice("premium", "half");
    var pFullMkt = getMarketPrice("premium", "full");
    var pPct = computeDiscountPercent(pHalfMkt, pHalf);
    var ccPrice = getOurTierPrice("cheesecake", "fixed") || 1400;

    const simpleGroup = document.createElement("optgroup");
    simpleGroup.label = "Simple flavours (½ kg " + formatInr(sHalf) + " / 1 kg " + formatInr(sFull) + ")";

    const premiumGroup = document.createElement("optgroup");
    if (pHalfMkt && pFullMkt && pPct > 0) {
      premiumGroup.label =
        "Premium flavours (½ kg " + formatInr(pHalf) + " · 1 kg " + formatInr(pFull) + ")";
    } else {
      premiumGroup.label = "Premium flavours (½ kg " + formatInr(pHalf) + " / 1 kg " + formatInr(pFull) + ")";
    }

    const cheesecakeGroup = document.createElement("optgroup");
    cheesecakeGroup.label = "Cheesecake (6 inch " + formatInr(ccPrice) + ")";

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
        enquiryGroup.appendChild(opt);
      }
    });

    if (simpleGroup.children.length)     flavourSelect.appendChild(simpleGroup);
    if (premiumGroup.children.length)    flavourSelect.appendChild(premiumGroup);
    if (cheesecakeGroup.children.length) flavourSelect.appendChild(cheesecakeGroup);
    if (enquiryGroup.children.length)    flavourSelect.appendChild(enquiryGroup);
  }

  function syncSizeToFlavourTier(flavourSelect, sizeSelect) {
    if (!flavourSelect || !sizeSelect) return;
    var tier = getFlavourTier(flavourSelect.value);

    if (tier === "cheesecake") {
      for (var ci = 0; ci < sizeSelect.options.length; ci++) {
        if (sizeSelect.options[ci].value.toLowerCase().indexOf("cheesecake") !== -1) {
          sizeSelect.selectedIndex = ci;
          break;
        }
      }
      return;
    }

    if (tier !== "simple" && tier !== "premium") return;

    var curWeight = getSizeWeight(sizeSelect.value);
    if (["half", "full", "onehalf", "two"].indexOf(curWeight) === -1) return;

    for (var si = 0; si < sizeSelect.options.length; si++) {
      var val = sizeSelect.options[si].value;
      if (getSizeWeight(val) === curWeight && val.toLowerCase().indexOf(tier) !== -1) {
        sizeSelect.selectedIndex = si;
        break;
      }
    }
  }

  function buildPriceHtml(details, suffixText) {
    if (details.tier === "custom") {
      return '<span class="price-enquiry">Made to order · price confirmed on WhatsApp</span>';
    }
    if (!details || details.price === null) {
      return '<span class="price-enquiry">We will confirm the price on WhatsApp</span>';
    }

    var suffix = suffixText ? '<span class="price-suffix">' + suffixText + "</span>" : "";

    if (details.marketPrice && details.discountPct > 0) {
      return (
        '<span class="price-promo">' +
          '<span class="price-promo__row">' +
            '<del class="price-struck">' + formatInr(details.marketPrice) + "</del>" +
            '<strong class="price-ours">' + formatInr(details.price) + "</strong>" +
          "</span>" +
        "</span>"
      );
    }

    return (
      '<span class="price-regular">' +
        '<strong class="price-ours">' + formatInr(details.price) + "</strong>" +
        suffix +
      "</span>"
    );
  }

  function buildCakeAlt(item, suffix) {
    var name = item && item.name ? item.name : "Custom Cake";
    var tierDesc = item && item.tier === "custom"
      ? "made-to-order custom cake"
      : (item && item.tier === "premium" ? "premium home-baked cake" : "simple home-baked cake");
    return name + (suffix ? (" — " + suffix) : "") + " — " + tierDesc + " by Warm Apron, Warje, Pune";
  }

  /* ── Featured cake selector & block (Home) ──────────────── */

  function initFeaturedCake() {
    const form = document.getElementById("featured-order-form");
    if (!form) return;

    const cakes = (CONFIG.catalog && Array.isArray(CONFIG.catalog.ready48h) && CONFIG.catalog.ready48h.length)
      ? CONFIG.catalog.ready48h
      : (CONFIG.featuredCake ? [{
          name: CONFIG.featuredCake.title,
          photo: CONFIG.featuredCake.thumbnails && CONFIG.featuredCake.thumbnails[0] ? CONFIG.featuredCake.thumbnails[0].photo : null,
          defaultFlavour: CONFIG.featuredCake.defaultFlavour,
          extraViews: (CONFIG.featuredCake.thumbnails || []).slice(1),
        }] : []);

    if (!cakes.length) return;

    const selectorWrap = document.getElementById("cake-selector");
    const titleEl      = document.getElementById("featured-cake-title");
    const noticeEl     = document.getElementById("featured-cake-notice");
    const priceEl      = document.getElementById("featured-cake-price");
    const mainSlot     = document.getElementById("featured-main-slot");
    const thumbsWrap   = document.getElementById("featured-thumbs");
    const sizeSelect   = document.getElementById("featured-size");
    const flavourSelect= document.getElementById("featured-flavour");
    const submitBtn    = document.getElementById("featured-submit-btn");
    const fullOrderLink= document.getElementById("featured-full-order-link");
    const stickyWaBtn  = document.getElementById("sticky-whatsapp-btn");

    if (noticeEl && CONFIG.featuredCake && CONFIG.featuredCake.notice) {
      noticeEl.textContent = CONFIG.featuredCake.notice;
    }

    populateSizeSelect(sizeSelect);
    populateFlavourSelect(flavourSelect);

    var activeCake = cakes[0];

    function renderMainSlot(cakeName, view) {
      if (!mainSlot) return;
      mainSlot.innerHTML = "";
      if (view && view.photo) {
        const img = document.createElement("img");
        img.src = view.photo;
        img.alt = buildCakeAlt(activeCake, view.label);
        img.width = 480;
        img.height = 600;
        mainSlot.setAttribute("aria-label", cakeName + " — " + view.label);
        mainSlot.appendChild(img);
      } else {
        mainSlot.setAttribute("aria-label", cakeName + " — photo coming soon");
        const t = document.createElement("span");
        t.className = "photo-tile__title";
        t.textContent = cakeName;
        const c = document.createElement("span");
        c.className = "photo-tile__caption";
        c.textContent = view ? ("Photo coming soon · " + view.label) : "Photo coming soon";
        mainSlot.appendChild(t);
        mainSlot.appendChild(c);
      }
    }

    function renderThumbnails(cake) {
      if (!thumbsWrap) return;
      thumbsWrap.innerHTML = "";

      const views = [];
      if (cake.photo) {
        views.push({ label: "Front view", photo: cake.photo });
      }
      if (Array.isArray(cake.extraViews)) {
        cake.extraViews.forEach(function (v) {
          if (v && v.photo) views.push(v);
        });
      }

      if (!views.length) {
        thumbsWrap.hidden = true;
        renderMainSlot(cake.name, null);
        return;
      }

      renderMainSlot(cake.name, views[0]);

      // Only show the thumbnail strip when existing extra views are present
      if (views.length <= 1) {
        thumbsWrap.hidden = true;
        return;
      }

      thumbsWrap.hidden = false;
      views.forEach(function (thumb, idx) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "featured__thumb" + (idx === 0 ? " active" : "");
        btn.setAttribute("aria-label", cake.name + " — " + thumb.label);
        btn.setAttribute("aria-pressed", idx === 0 ? "true" : "false");

        const img = document.createElement("img");
        img.src = thumb.photo;
        img.alt = cake.name + " — " + thumb.label;
        img.width = 64;
        img.height = 64;
        btn.appendChild(img);

        btn.addEventListener("click", function () {
          thumbsWrap.querySelectorAll(".featured__thumb").forEach(function (b) {
            b.classList.remove("active");
            b.setAttribute("aria-pressed", "false");
          });
          btn.classList.add("active");
          btn.setAttribute("aria-pressed", "true");
          renderMainSlot(cake.name, thumb);
        });

        thumbsWrap.appendChild(btn);
      });
    }

    function updateFeaturedPrice() {
      if (!priceEl) return;
      var sizeVal = sizeSelect ? sizeSelect.value : "";
      var flavourVal = flavourSelect ? flavourSelect.value : "";
      var details = lookupPriceDetails(sizeVal, flavourVal, activeCake ? activeCake.name : "");
      var suffix = "";
      if (details.weight === "half") suffix = "1/2 kg";
      else if (details.weight === "full") suffix = "1 kg";
      else if (details.weight === "onehalf") suffix = "1.5 kg";
      else if (details.weight === "two") suffix = "2 kg";
      else if (details.weight === "fixed") suffix = "6 inch";
      priceEl.innerHTML = buildPriceHtml(details, suffix);
    }

    function selectCake(cake, chipIndex) {
      activeCake = cake;

      if (selectorWrap) {
        selectorWrap.querySelectorAll(".cake-chip").forEach(function (chip) {
          var isSelected = Number(chip.dataset.i) === chipIndex;
          chip.classList.toggle("is-selected", isSelected);
          chip.setAttribute("aria-checked", isSelected ? "true" : "false");
          chip.setAttribute("tabindex", isSelected ? "0" : "-1");
        });
      }

      if (titleEl) titleEl.textContent = cake.name;
      var heroImg = document.getElementById("hero-cake-img");
      if (heroImg && cake.photo) { heroImg.src = cake.photo; heroImg.alt = buildCakeAlt(cake); }
      var heroName = document.getElementById("hero-cake-name");
      if (heroName) heroName.textContent = cake.name;
      var heroBtn = document.getElementById("hero-order-btn");
      if (heroBtn) heroBtn.href = "order.html?cake=" + encodeURIComponent(cake.name);
      if (submitBtn) submitBtn.textContent = "Order " + cake.name + " on WhatsApp";
      if (fullOrderLink) {
        var qs = "cake=" + encodeURIComponent(cake.name);
        if (cake.defaultFlavour) qs += "&flavour=" + encodeURIComponent(cake.defaultFlavour);
        fullOrderLink.href = "order.html?" + qs;
      }

      renderThumbnails(cake);

      if (flavourSelect && cake.defaultFlavour) {
        for (var fi = 0; fi < flavourSelect.options.length; fi++) {
          if (flavourSelect.options[fi].value === cake.defaultFlavour) {
            flavourSelect.selectedIndex = fi;
            break;
          }
        }
        syncSizeToFlavourTier(flavourSelect, sizeSelect);
      }

      updateFeaturedPrice();
    }

    // Build "Choose a cake" selector chips
    if (selectorWrap) {
      selectorWrap.innerHTML = "";
      function tierOf(cake) {
        if (cake.season) return "season";
        return cake.tier === "premium" ? "premium" : "simple";
      }
      var groupEls = {};
      ["season", "premium", "simple"].forEach(function (t) {
        var g = document.createElement("div");
        g.className = "cake-selector__group";
        g.setAttribute("role", "group");
        var lab = document.createElement("span");
        lab.className = "cake-selector__grouplabel";
        lab.textContent = t === "season" ? "Christmas & New Year" : (t === "premium" ? "Premium cakes" : "Simple cakes");
        g.appendChild(lab);
        groupEls[t] = g;
      });
      cakes.forEach(function (cake, idx) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.dataset.i = idx;
        chip.className = "cake-chip" + (idx === 0 ? " is-selected" : "");
        chip.setAttribute("role", "radio");
        chip.setAttribute("aria-checked", idx === 0 ? "true" : "false");
        chip.setAttribute("tabindex", idx === 0 ? "0" : "-1");

        if (cake.photo) {
          const img = document.createElement("img");
          img.src = cake.photo;
          img.alt = "";
          img.width = 34;
          img.height = 34;
          img.className = "cake-chip__img";
          chip.appendChild(img);
        }

        const label = document.createElement("span");
        label.className = "cake-chip__name";
        label.textContent = cake.name;
        chip.appendChild(label);

        chip.addEventListener("click", function () {
          selectCake(cake, idx);
        });

        chip.addEventListener("keydown", function (e) {
          const chips = Array.from(selectorWrap.querySelectorAll(".cake-chip")).sort(function (x, y) { return x.dataset.i - y.dataset.i; });
          var targetIdx = -1;
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            targetIdx = (idx + 1) % chips.length;
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            targetIdx = (idx - 1 + chips.length) % chips.length;
          } else if (e.key === "Home") {
            targetIdx = 0;
          } else if (e.key === "End") {
            targetIdx = chips.length - 1;
          }
          if (targetIdx !== -1) {
            e.preventDefault();
            selectCake(cakes[targetIdx], targetIdx);
            chips[targetIdx].focus();
          }
        });

        groupEls[tierOf(cake)].appendChild(chip);
      });
      ["season", "premium", "simple"].forEach(function (t) {
        if (groupEls[t].children.length > 1) selectorWrap.appendChild(groupEls[t]);
      });
    }

    if (flavourSelect) {
      flavourSelect.addEventListener("change", function () {
        syncSizeToFlavourTier(flavourSelect, sizeSelect);
        updateFeaturedPrice();
      });
    }

    if (sizeSelect) {
      sizeSelect.addEventListener("change", updateFeaturedPrice);
    }

    function sendFeaturedWhatsApp() {
      const size = sizeSelect ? sizeSelect.value : "";
      const flavour = flavourSelect ? flavourSelect.value : "";
      const msgInput = document.getElementById("featured-message");
      const msgText = msgInput ? msgInput.value.trim() : "";

      const lines = [
        "Hi Anjali! I'd like to order " + activeCake.name + " on Warm Apron.",
        "",
        "Cake: " + activeCake.name,
        "Size: " + (size || "—"),
        "Flavour: " + (flavour || "—"),
        "Message on cake: " + (msgText || "None"),
        "",
        "Please confirm availability (usually 24h notice) and pricing.",
      ];
      openWhatsApp(lines.join("\n"));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sendFeaturedWhatsApp();
    });

    if (stickyWaBtn) {
      stickyWaBtn.addEventListener("click", function (e) {
        e.preventDefault();
        sendFeaturedWhatsApp();
      });
    }

    // Default = first cake
    selectCake(cakes[0], 0);
  }

  /* ── Premium Flavours Section (Home) ────────────────────── */

  function initPremiumFlavoursSection() {
    const banner = document.getElementById("premium-pricing-banner");
    const grid   = document.getElementById("grid-premium-flavours");
    if (!grid || !CONFIG.flavours) return;

    const pHalf    = getOurTierPrice("premium", "half") || 650;
    const pFull    = getOurTierPrice("premium", "full") || 1300;
    const mHalf    = getMarketPrice("premium", "half");
    const mFull    = getMarketPrice("premium", "full");
    const halfPct  = computeDiscountPercent(mHalf, pHalf);
    const fullPct  = computeDiscountPercent(mFull, pFull);

    if (banner) {
      var bannerHtml = "";
      if (mHalf && halfPct > 0) {
        bannerHtml +=
          '<div class="premium-rate-pill">' +
            '<span class="premium-rate-pill__size">1/2 kg</span>' +
            '<del class="price-struck">' + formatInr(mHalf) + "</del>" +
            '<strong class="price-ours">' + formatInr(pHalf) + "</strong>" +
            '' +
          "</div>";
      } else {
        bannerHtml += '<div class="premium-rate-pill"><span class="premium-rate-pill__size">1/2 kg</span><strong>' + formatInr(pHalf) + "</strong></div>";
      }

      if (mFull && fullPct > 0) {
        bannerHtml +=
          '<div class="premium-rate-pill">' +
            '<span class="premium-rate-pill__size">1 kg</span>' +
            '<del class="price-struck">' + formatInr(mFull) + "</del>" +
            '<strong class="price-ours">' + formatInr(pFull) + "</strong>" +
            '' +
          "</div>";
      } else {
        bannerHtml += '<div class="premium-rate-pill"><span class="premium-rate-pill__size">1 kg</span><strong>' + formatInr(pFull) + "</strong></div>";
      }

      banner.innerHTML = bannerHtml;
    }

    const premiumFlavours = CONFIG.flavours.filter(function (f) {
      return typeof f === "object" && f.tier === "premium";
    });

    grid.innerHTML = "";
    premiumFlavours.forEach(function (f) {
      const chip = document.createElement("a");
      chip.className = "premium-chip";
      chip.href = "order.html?flavour=" + encodeURIComponent(f.name);
      chip.textContent = f.name;
      grid.appendChild(chip);
    });
  }

  function hydrateFaqFlavours() {
    const el = document.getElementById("faq-flavours-answer");
    if (!el || !CONFIG.flavours) return;

    const groups = { simple: [], premium: [], cheesecake: [], enquiry: [] };
    CONFIG.flavours.forEach(function (f) {
      var name = typeof f === "object" ? f.name : f;
      var tier = typeof f === "object" ? f.tier : null;
      if (tier === "simple") groups.simple.push(name);
      else if (tier === "premium") groups.premium.push(name);
      else if (tier === "cheesecake") groups.cheesecake.push(name);
      else groups.enquiry.push(name);
    });

    var pHalf = getOurTierPrice("premium", "half") || 650;
    var pFull = getOurTierPrice("premium", "full") || 1300;
    var mHalf = getMarketPrice("premium", "half");
    var mFull = getMarketPrice("premium", "full");
    var pct   = computeDiscountPercent(mHalf, pHalf);
    var premLabel = (mHalf && mFull && pct > 0)
      ? ("½ kg " + formatInr(pHalf) + " · 1 kg " + formatInr(pFull))
      : ("½ kg " + formatInr(pHalf) + " / 1 kg " + formatInr(pFull));

    el.innerHTML =
      "<p><strong>Simple flavours (½ kg " + formatInr(getOurTierPrice("simple", "half") || 500) + " / 1 kg " + formatInr(getOurTierPrice("simple", "full") || 1000) + "):</strong> " + groups.simple.join(", ") + ".</p>\n" +
      "<p><strong>Premium flavours (" + premLabel + "):</strong> " + groups.premium.join(", ") + ".</p>\n" +
      "<p><strong>Cheesecakes (6 inch fixed, " + formatInr(getOurTierPrice("cheesecake", "fixed") || 1400) + "):</strong> " + groups.cheesecake.join(", ") + ".</p>\n" +
      "<p><strong>Special / custom (price on enquiry):</strong> " + groups.enquiry.join(", ") + ".</p>";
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
        img.loading = "lazy";
        img.src = item.photo;
        img.alt = item.alt || buildCakeAlt(item);
        img.width = 400;
        img.height = 500;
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
      var label = item.price ? "½ kg " + formatInr(item.price.half) + " · 1 kg " + formatInr(item.price.full)
        : item.tier === "custom" ? "Made to order"
        : item.tier === "premium" ? "From " + formatInr(getOurTierPrice("premium", "half"))
        : item.tier === "simple" ? "From " + formatInr(getOurTierPrice("simple", "half"))
        : item.priceLabel;
      if (label) {
        const priceP = document.createElement("p");
        priceP.className = "product-card__price";
        priceP.textContent = label;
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
    var specials = priceAnchorOrder(CONFIG.catalog.specials);
    var specialsSection = document.getElementById("specials-section");
    if (!specials || !specials.length) {
      if (specialsSection) specialsSection.style.display = "none";
      return;
    }

    var SPECIALS_LIMIT = 8;
    var activeTier = "all";
    var expanded = false;
    var filtersWrap = document.getElementById("catalog-filters");
    var moreWrap = document.getElementById("catalog-more-wrap");
    var moreBtn = document.getElementById("catalog-show-more");

    function renderSpecials() {
      var filtered = activeTier === "all"
        ? specials
        : specials.filter(function (item) { return item.tier === activeTier || item.group === activeTier; });
      var visible = expanded ? filtered : filtered.slice(0, SPECIALS_LIMIT);
      renderCatalogGrid("grid-specials", visible);
      if (moreWrap) {
        moreWrap.hidden = expanded || filtered.length <= SPECIALS_LIMIT;
      }
    }

    if (filtersWrap) {
      filtersWrap.querySelectorAll(".filter-chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          activeTier = chip.dataset.tier || "all";
          expanded = false;
          filtersWrap.querySelectorAll(".filter-chip").forEach(function (c) {
            var active = c === chip;
            c.classList.toggle("is-active", active);
            c.setAttribute("aria-pressed", active ? "true" : "false");
          });
          renderSpecials();
        });
      });
    }

    if (moreBtn) {
      moreBtn.addEventListener("click", function () {
        expanded = true;
        renderSpecials();
      });
    }

    renderSpecials();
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
    const specials = priceAnchorOrder((CONFIG.catalog && CONFIG.catalog.specials) || []);
    const ownIdea = { name: "My own idea / reference", photo: null, filterTier: "custom" };
    const allItems = items.concat(specials).concat([ownIdea]);

    const params    = new URLSearchParams(window.location.search);
    const cakeParam = params.get("cake");
    const filtersWrap = document.getElementById("order-design-filters");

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

      var custom = item.tier === "custom";
      var note = document.getElementById("made-to-order-note");
      if (note) note.hidden = !custom;
      var ideaLabel = document.querySelector('label[for="design-idea"]');
      if (ideaLabel) ideaLabel.textContent = custom ? "Theme, name, age, colours and toppers" : "What should we change? (colours, flowers, text, size, theme)";
      document.dispatchEvent(new CustomEvent("design-changed"));

      // Show preview panel
      if (preview) {
        if (item.photo) {
          previewImg.src = item.photo;
          previewImg.alt = buildCakeAlt(item);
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

    function applyPickerFilter(tier) {
      var cards = Array.from(grid.querySelectorAll(".design-card"));
      cards.forEach(function (c) {
        var matches = tier === "all" || c.dataset.tier === tier || c.dataset.group === tier;
        c.hidden = !matches;
      });
      var visibleCards = cards.filter(function (c) { return !c.hidden; });
      var selectedVisible = visibleCards.find(function (c) {
        return c.classList.contains("design-card--selected");
      });
      cards.forEach(function (c) {
        c.setAttribute("tabindex", "-1");
      });
      if (selectedVisible) {
        selectedVisible.setAttribute("tabindex", "0");
      } else if (visibleCards.length) {
        visibleCards[0].setAttribute("tabindex", "0");
      }
    }

    allItems.forEach(function (item, idx) {
      const card = document.createElement("div");
      card.className = "design-card";
      card.dataset.tier = item.filterTier || item.tier || "all";
      if (item.group) card.dataset.group = item.group;
      card.setAttribute("role", "radio");
      card.setAttribute("aria-checked", "false");
      card.setAttribute("tabindex", idx === 0 ? "0" : "-1");
      card.setAttribute("aria-label", item.name);

      if (item.photo) {
        const img = document.createElement("img");
        img.src  = item.photo;
        img.alt  = buildCakeAlt(item);
        img.width = 400;
        img.height = 500;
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

      // Keyboard: Space/Enter to select, arrows to move focus among visible cards
      card.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          selectCard(card, item);
        }
        const cards = Array.from(grid.querySelectorAll(".design-card:not([hidden])"));
        const i = cards.indexOf(card);
        if (i === -1 || !cards.length) return;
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

    if (filtersWrap) {
      filtersWrap.querySelectorAll(".filter-chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          var tier = chip.dataset.tier || "all";
          filtersWrap.querySelectorAll(".filter-chip").forEach(function (c) {
            var active = c === chip;
            c.classList.toggle("is-active", active);
            c.setAttribute("aria-pressed", active ? "true" : "false");
          });
          applyPickerFilter(tier);
        });
      });
    }
  }

  /* ── Order form (keep all v1 behaviour) ─────────────────── */

  function setOrderStep(stepNum) {
    const stepsEl = document.getElementById("order-steps");
    if (!stepsEl) return;
    stepsEl.querySelectorAll(".order-step").forEach(function (li) {
      var n = Number(li.getAttribute("data-step"));
      li.classList.toggle("is-active", n === stepNum);
      li.classList.toggle("is-done", n < stepNum);
      if (n === stepNum) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
  }

  function initOrderForm() {
    const form = document.getElementById("order-form");
    if (!form) return;

    // ── Design picker
    initDesignPicker();

    const flavourSelect  = document.getElementById("flavour");
    const servingsSelect = document.getElementById("servings");
    const estimateBody   = document.getElementById("live-estimate-body");

    populateFlavourSelect(flavourSelect);
    populateSizeSelect(servingsSelect);

    document.addEventListener("design-changed", function () { updateLiveEstimate(); });
    ["design-idea", "ref-link", "ref-image"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener(id === "ref-image" ? "change" : "input", function () { updateLiveEstimate(); });
    });

    function updateLiveEstimate() {
      if (!estimateBody) return;
      var sVal = servingsSelect ? servingsSelect.value : "";
      var fVal = flavourSelect ? flavourSelect.value : "";

      if (!sVal && !fVal) {
        estimateBody.innerHTML =
          '<p class="estimate-box__empty">Choose a size and flavour above to see your price, 50% advance, and balance.</p>';
        return;
      }

      var tier = getFlavourTier(fVal);
      var weight = getSizeWeight(sVal);
      var design = findDesign(currentDesignName());

      if (design && design.tier === "custom") {
        estimateBody.innerHTML =
          '<p class="estimate-box__enquiry"><strong>Made to order.</strong> We confirm the price and date on WhatsApp. No payment until then.</p>';
        return;
      }
      if (design && design.tier === "premium" && tier === "simple") tier = "premium";

      // Enquiry / bigger-or-tiered
      if (
        (fVal && (tier === "enquiry" || tier === null)) ||
        (sVal && weight === null)
      ) {
        estimateBody.innerHTML =
          '<p class="estimate-box__enquiry">We will confirm the price on WhatsApp.</p>';
        return;
      }

      // Only one of size/flavour selected so far
      if (!sVal || !fVal) {
        if (fVal && tier === "premium") {
          var pHalf = getOurTierPrice("premium", "half") || 650;
          var mHalf = getMarketPrice("premium", "half");
          var pct   = computeDiscountPercent(mHalf, pHalf);
          estimateBody.innerHTML =
            '<p class="estimate-box__empty">' +
              "Premium flavour selected (" +
              (mHalf && pct ? ("<del>" + formatInr(mHalf) + "</del> " + formatInr(pHalf) + " for 1/2 kg") : (formatInr(pHalf) + " for 1/2 kg")) +
              "). Choose a size above to calculate your 50% advance." +
            "</p>";
        } else {
          estimateBody.innerHTML =
            '<p class="estimate-box__empty">Select both size and flavour to see your estimate.</p>';
        }
        return;
      }

      var details = lookupPriceDetails(sVal, fVal);
      if (details.price === null) {
        estimateBody.innerHTML =
          '<p class="estimate-box__enquiry">We will confirm the price on WhatsApp.</p>';
        return;
      }

      if (hasExtras()) {
        estimateBody.innerHTML =
          '<p class="estimate-box__enquiry"><strong>Custom cake: from ' + formatInr(details.price) + '.</strong> Extra toppers and changes are charged. We confirm the final price on WhatsApp.</p>';
        return;
      }

      var advPct = CONFIG.prices && CONFIG.prices.advancePercent ? CONFIG.prices.advancePercent : 50;
      var advanceAmt = ceilTo10(details.price * advPct / 100);
      var balanceAmt = details.price - advanceAmt;

      estimateBody.innerHTML =
        '<dl class="conf-dl conf-dl--price">' +
          "<dt>Estimated total</dt><dd>" + buildPriceHtml(details, "") + "</dd>" +
          "<dt>" + advPct + "% advance</dt><dd><strong>" + formatInr(advanceAmt) + "</strong> <small>(after WhatsApp confirmation)</small></dd>" +
          "<dt>Balance at pickup</dt><dd><strong>" + formatInr(balanceAmt) + "</strong></dd>" +
        "</dl>" +
        '<p class="estimate-box__note">Delivery, if requested, is extra and quoted on WhatsApp.</p>';
    }

    if (flavourSelect) {
      flavourSelect.addEventListener("change", function () {
        syncSizeToFlavourTier(flavourSelect, servingsSelect);
        updateLiveEstimate();
        setOrderStep(2);
      });
    }

    if (servingsSelect) {
      servingsSelect.addEventListener("change", function () {
        updateLiveEstimate();
        setOrderStep(2);
      });
    }

    // Track progress header step as visitor moves into Details
    ["occasion", "date-needed", "delivery-area", "customer-name", "customer-phone"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener("focus", function () { setOrderStep(2); });
      }
    });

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

    // ── Pre-fill from query params (?occasion=..., ?flavour=..., ?cake= handled by initDesignPicker)
    const params = new URLSearchParams(window.location.search);
    const occasionParam = params.get("occasion");
    if (occasionParam && form.occasion && !form.occasion.value) {
      form.occasion.value = occasionParam;
    }
    const flavourParam = params.get("flavour");
    if (flavourParam && flavourSelect) {
      for (var fp = 0; fp < flavourSelect.options.length; fp++) {
        if (flavourSelect.options[fp].value.toLowerCase() === flavourParam.toLowerCase()) {
          flavourSelect.selectedIndex = fp;
          syncSizeToFlavourTier(flavourSelect, servingsSelect);
          break;
        }
      }
    } else if (params.get("cake") && CONFIG.catalog && Array.isArray(CONFIG.catalog.ready48h)) {
      var cakeParam = params.get("cake");
      for (var cp = 0; cp < CONFIG.catalog.ready48h.length; cp++) {
        var cItem = CONFIG.catalog.ready48h[cp];
        if (cItem.name.toLowerCase() === cakeParam.toLowerCase() && cItem.defaultFlavour && flavourSelect) {
          for (var fp2 = 0; fp2 < flavourSelect.options.length; fp2++) {
            if (flavourSelect.options[fp2].value === cItem.defaultFlavour) {
              flavourSelect.selectedIndex = fp2;
              break;
            }
          }
          break;
        }
      }
    }
    updateLiveEstimate();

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

    // ── Phone autofill: "+91 98765 43210" / "098765-43210" must pass the 10-digit check
    function normalisePhone(el) {
      if (!el || !el.value) return;
      let d = el.value.replace(/[\s()+.\-]/g, "");
      if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
      else if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
      if (d !== el.value) el.value = d;
    }
    const phoneInputs = [document.getElementById("customer-phone"), document.getElementById("gift-receiver-phone")];
    phoneInputs.forEach(function (el) {
      if (el) el.addEventListener("change", function () { normalisePhone(el); });
    });

    // ── Gift toggle
    const giftCheckbox = document.getElementById("is-gift");
    const giftFields   = document.getElementById("gift-fields");
    // Hidden gift fields stay disabled so autofill cannot silently block the order
    function syncGiftFields() {
      if (!giftFields) return;
      giftFields.querySelectorAll("input, textarea").forEach(function (el) {
        el.disabled = !(giftCheckbox && giftCheckbox.checked);
      });
    }
    syncGiftFields();
    window.addEventListener("pageshow", syncGiftFields); // back button restores the tick

    if (giftCheckbox && giftFields) {
      giftCheckbox.addEventListener("change", function () {
        syncGiftFields();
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
    const lastOrder = { key: "", at: 0, label: "" };
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      syncGiftFields();
      phoneInputs.forEach(normalisePhone);

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn && submitBtn.textContent !== "Sending…") lastOrder.label = submitBtn.textContent;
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

      // A repeat tap on the same order within 2 minutes must not create a second row
      const orderKey = JSON.stringify(Object.assign({}, data, { submittedAt: "" }));
      if (orderKey === lastOrder.key && Date.now() - lastOrder.at < 120000) {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = lastOrder.label; }
        return;
      }
      lastOrder.key = orderKey;
      lastOrder.at = Date.now();

      // No backup receiver configured yet: WhatsApp is the only channel, so say nothing about a server.
      if (!scriptUrl || scriptUrl.indexOf("TODO") !== -1) {
        handleOrderSuccess(data, false);
        return;
      }

      const abort = window.AbortController ? new AbortController() : null;
      if (abort) setTimeout(function () { abort.abort(); }, 12000); // never stay on "Sending…"

      fetch(scriptUrl, {
        signal:  abort ? abort.signal : undefined,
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
    return lookupPriceDetails(servings, flavour).price;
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
      var svg = qr.createSvgTag({ cellSize: 4, margin: 8, alt: "QR code" });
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

    setOrderStep(3);

    var details = lookupPriceDetails(data.servings, data.flavour, data.design);
    if (hasExtras() && details.price !== null) {
      details = { price: null, marketPrice: null, discountPct: 0, tier: "custom", weight: details.weight };
    }
    var price = details.price;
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
      if (elPrice)   elPrice.innerHTML     = buildPriceHtml(details, "");
      if (elAdvance) elAdvance.textContent = formatInr(advanceAmt) + " (" + advPct + "%, rounded up to nearest ₹10)";
      if (elBalance) elBalance.textContent = formatInr(balanceAmt) + " at pickup";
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

  /* Ways to send the order: app/web link, scan with phone (laptops), or copy the text. */
  function showSendOptions(data, orderId) {
    var panel = document.getElementById("confirmation-panel");
    if (!panel) return;
    var old = document.getElementById("conf-send");
    if (old) old.remove();

    var message = buildWhatsAppMessage(data) + "\nOrder ID: " + orderId;
    var url = "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(message);

    var box = document.createElement("div");
    box.id = "conf-send";
    box.className = "conf-section conf-send";
    box.innerHTML =
      '<h3 class="conf-section__title">Send your order to Anjali</h3>' +
      '<p>Your order reaches us only when the WhatsApp message is sent.</p>' +
      '<div class="conf-send__actions">' +
        '<button type="button" class="btn btn--primary" id="conf-send-open">Open WhatsApp</button>' +
        '<button type="button" class="btn btn--outline" id="conf-send-copy">Copy order text</button>' +
      '</div>' +
      '<div class="conf-send__qr"><p>On a computer without WhatsApp? Scan this with your phone camera.</p><div id="conf-send-qr"></div></div>';

    var header = panel.querySelector(".conf-header");
    panel.insertBefore(box, header ? header.nextSibling : panel.firstChild);
    box.querySelector("#conf-send-open").addEventListener("click", function () { window.open(url, "_blank", "noopener"); });
    panel.setAttribute("data-clarity-mask", "true"); // customer details are not recorded
    renderQrSvg(box.querySelector("#conf-send-qr"), url);

    var copy = box.querySelector("#conf-send-copy");
    copy.addEventListener("click", function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(message).then(function () { copy.textContent = "Copied"; });
    });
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
        "One last step: send the WhatsApp message so Anjali receives your order."
      );
    }

    // Show confirmation panel with pricing + QR
    showConfirmationPanel(data, orderId);
    showSendOptions(data, orderId);
    track("order_submitted");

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
    initPremiumFlavoursSection();
    hydrateFaqFlavours();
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
    function real(el) { var t = el ? el.textContent.trim() : ""; return t !== "" && t !== "@" && t.indexOf("TODO") === -1; }
    if (wrap && real(fs)) wrap.hidden = false;
    var ig = document.getElementById("instagram-handle-display");
    if (ig) { var a = ig.closest("a"); if (a) a.style.display = real(ig) ? "" : "none"; }
    var upi = document.getElementById("upi-id-display");
    if (upi) { var blk = upi.closest(".upi-block"); if (blk) blk.style.display = real(upi) ? "" : "none"; }
  }, 0);
});


/* Seasonal snowfall (decorative; off for reduced-motion) */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var hero = document.querySelector(".hero--cake");
  if (!hero) return;
  var layer = document.createElement("div");
  layer.className = "snow";
  layer.setAttribute("aria-hidden", "true");
  var n = window.innerWidth < 600 ? 22 : 42;
  for (var i = 0; i < n; i++) {
    var f = document.createElement("span");
    f.className = "snow__flake";
    f.textContent = i % 3 === 0 ? "\u2744" : "\u2022";
    f.style.left = (Math.random() * 100) + "%";
    f.style.fontSize = (8 + Math.random() * 14) + "px";
    f.style.animationDuration = (7 + Math.random() * 9) + "s";
    f.style.animationDelay = (-Math.random() * 12) + "s";
    f.style.opacity = (0.45 + Math.random() * 0.5).toFixed(2);
    layer.appendChild(f);
  }
  hero.appendChild(layer);
})();


/* Hero shows our work: photos rotate by themselves, tap a dot to pick one; stops once the visitor touches the cake picker */
(function () {
  var img = document.getElementById("hero-cake-img");
  var name = document.getElementById("hero-cake-name");
  var btn = document.getElementById("hero-order-btn");
  var fig = img && img.closest(".hero__cake");
  if (!img || !fig || typeof CONFIG === "undefined" || !CONFIG.catalog) return;
  var pool = [{ name: "Pineapple Cake", photo: "images/pineapple.jpg" }].concat(CONFIG.catalog.specials || [])
    .filter(function (c) { return c.photo; });
  var seen = {}; pool = pool.filter(function (c) { if (seen[c.photo]) return false; seen[c.photo] = 1; return true; }).slice(0, 8);
  if (pool.length < 2) return;
  var i = 0, timer = null, stopped = false;
  var dots = document.createElement("div"); dots.className = "hero__dots";
  pool.forEach(function (c, n) {
    var d = document.createElement("button"); d.type = "button"; d.className = "hero__dot";
    d.setAttribute("aria-label", "Show " + c.name);
    d.addEventListener("click", function () { stop(); show(n); });
    dots.appendChild(d);
  });
  fig.appendChild(dots);
  function show(n) {
    i = n; var c = pool[n];
    img.style.opacity = 0;
    setTimeout(function () {
      img.src = c.photo; img.alt = c.name + " by Warm Apron, Warje, Pune";
      if (name) name.textContent = c.name;
      if (btn) btn.href = "order.html?cake=" + encodeURIComponent(c.name);
      img.style.opacity = 1;
    }, 180);
    [].forEach.call(dots.children, function (d, k) { d.classList.toggle("is-on", k === n); });
    var nx = new Image(); nx.src = pool[(n + 1) % pool.length].photo;
  }
  function stop() { stopped = true; clearInterval(timer); }
  show(0);
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) timer = setInterval(function () { if (!stopped) show((i + 1) % pool.length); }, 3200);
  var picker = document.getElementById("cake-selector");
  if (picker) picker.addEventListener("click", stop);
  fig.addEventListener("touchstart", function () { clearInterval(timer); }, { passive: true });
})();
