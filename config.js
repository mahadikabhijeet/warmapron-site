/**
 * config.js — Warm Apron site configuration (v2)
 * Fill every TODO before going live. See TODO.md for the full list.
 *
 * NEVER put secrets here. This file is public.
 */

const CONFIG = {

  // ── Business ──────────────────────────────────────────────────────────────
  businessName: "Warm Apron",
  tagline: "Home-baked cakes made for your day · Warje, Pune.",
  announcement: "Home-baked to order · Warje, Pune",

  // WhatsApp number — international format, no + or spaces, e.g. 919876543210
  // Number is stored encoded (not plain text) so scrapers reading the HTML do not see it; app.js decodes it only when a visitor taps a WhatsApp button.
  // TODO: owner to confirm this is Anjali's WhatsApp Business number.
  waEnc: "OTE4OTgzMjc4NjYw",

  // FSSAI registration number (required before going live)
  fssaiNumber: "TODO-FSSAI-NUMBER", // TODO: add once registered

  // ── Social & contact links ────────────────────────────────────────────────
  social: {
    instagramHandle: "@TODO",               // TODO: Anjali's Instagram handle
    instagramUrl: "https://instagram.com/", // TODO: full Instagram profile URL
    facebookUrl: "https://facebook.com/",   // TODO: full Facebook page URL (or null to hide)
  },

  // ── Order cut-off ─────────────────────────────────────────────────────────
  // Minimum hours ahead a customer must order
  cutoffHours: 24, // usual lead time; shorter is allowed as an enquiry (soft notice, not a block)

  // Hour of day (24h, local IST) after which same-day ordering is blocked
  // e.g. 18 means orders placed after 6 PM cannot be for 48 h from today
  dailyCutoffHour: null, // no daily cut-off; set an hour (0-23) only if Anjali wants one

  // ── Pricing (₹) — leave as null until confirmed ───────────────────────────
  prices: {
    tiers: [
      { label: "1/2 kg non-chocolate", price: 500 },   // owner: "about 500"
      { label: "1/2 kg chocolate", price: 650 },
      { label: "1 kg non-chocolate", price: 1000 },
      { label: "1 kg chocolate", price: 1300 },
    ],
    advancePercent: 50,     // 50% advance to confirm; balance paid at pickup
    deliveryCharge: null,   // delivery is NOT included in prices; pickup preferred, delivery on request (rider cost quoted on WhatsApp)
    minimumOrder: null,     // TODO: minimum order value or weight
  },

  // ── Flavours — each entry is {name, tier} where tier is 'plain' or 'choc'.
  // 'plain' maps to the non-chocolate price tier; 'choc' maps to the chocolate tier.
  // Keep in sync with prices.tiers below.
  flavours: [
    { name: "Vanilla",             tier: "plain" },
    { name: "Strawberry",          tier: "plain" },
    { name: "Pineapple",           tier: "plain" },
    { name: "Mango",               tier: "plain" },
    { name: "Mix Fruit",           tier: "plain" },
    { name: "Butter Scotch",       tier: "plain" },
    { name: "Rasmalai",            tier: "plain" },
    { name: "Black Forest",        tier: "choc"  },
    { name: "White Forest",        tier: "choc"  },
    { name: "Chocolate",           tier: "choc"  },
    { name: "Dark Chocolate",      tier: "choc"  },
    { name: "Chocolate Truffle",   tier: "choc"  },
    { name: "Other (tell us)",     tier: null    },
  ],

  // ── Serving/size options ──────────────────────────────────────────────────
  servingOptions: [
    "1/2 kg: ₹500 (₹650 if chocolate)",
    "1 kg: ₹1,000 (₹1,300 if chocolate)",
    "Bigger or tiered: ask us for a price",
  ],

  // ── Delivery areas ────────────────────────────────────────────────────────
  deliveryAreas: [
    "Pickup from Warje kitchen (preferred)",
    "Delivery on request: Warje",
    "Delivery on request: Kothrud",
    "Delivery on request: Karve Nagar",
    "Delivery on request: Bavdhan",
    // TODO: add / remove areas with Anjali
  ],

  // ── Featured cake block (below hero) ──────────────────────────────────────
  featuredCake: {
    title: "Pineapple Cake", // TODO: Anjali to confirm name and flavour
    notice: "(usually 24 hours' notice)",
    priceLabel: "From ₹500 (1/2 kg)",
    thumbnails: [
      // Drop real image paths here (e.g. "images/featured-1.jpg") when ready
      { label: "Front view", photo: "images/pineapple.jpg" },
      { label: "Top view", photo: "images/pineapple-top.jpg" },
      { label: "Side view", photo: "images/pineapple-side.jpg" },
    ],
  },

  // ── Catalog grids (drop real photo paths in `photo` when ready) ───────────
  catalog: {
    ready48h: [
      { name: "Pineapple Cake",       priceLabel: "From ₹500", photo: "images/pineapple-side.jpg"       },
      { name: "Christmas Drip Cake",  priceLabel: "From ₹500", photo: "images/christmas-drip-side.jpg"  },
      { name: "Pink Bow Cake",        priceLabel: "From ₹500", photo: "images/pink-bow-side.jpg"        },
      { name: "Pink Rosette Cake",    priceLabel: "From ₹500", photo: "images/pink-rosette.jpg"         },
      { name: "Orange Rose Cake",     priceLabel: "From ₹500", photo: "images/orange-roses.jpg"         },
    ],
    custom5day: [
      { name: "TODO Custom Cake 1", priceLabel: "From ₹ TODO", photo: null }, // TODO
      { name: "TODO Custom Cake 2", priceLabel: "From ₹ TODO", photo: null }, // TODO
      { name: "TODO Custom Cake 3", priceLabel: "From ₹ TODO", photo: null }, // TODO
      { name: "TODO Custom Cake 4", priceLabel: "From ₹ TODO", photo: null }, // TODO
    ],
  },

  // ── About Anjali block ────────────────────────────────────────────────────
  about: {
    heading: "Baked at home in Warje",
    photo: null, // TODO: set to e.g. "images/anjali-kitchen.jpg" once shot
    photoAlt: "Anjali in the Warm Apron home kitchen in Warje, Pune",
    bio1: "Anjali bakes every cake herself in her home kitchen in Warje, Pune.", // TODO: add her own story when she is ready // TODO
    bio2: "Every cake is baked fresh to order with about 24 hours' notice. Every sponge is baked in our home kitchen, not bought ready-made or stored in a freezer.",
  },

  // ── Operating hours & pickup area ─────────────────────────────────────────
  hours: {
    days: "", // hours are intentionally not shown on the site
    timings: "",
    closedOn: "",
    pickupArea: "Warje, Pune (exact pickup pin shared after order confirmation)",
  },

  // ── UPI / payment ─────────────────────────────────────────────────────────
  upiQrImagePath: "images/upi-qr.png", // TODO: replace with real QR once generated
  upiQrReady: false,                   // TODO: set to true once images/upi-qr.png exists
  upiId: "TODO@upi",                   // TODO: Anjali's UPI ID
  upiName: "Warm Apron",               // display name shown in UPI deep link / QR

  // ── Analytics — IDs only; never secret keys ───────────────────────────────
  clarityProjectId: "TODO_CLARITY_ID",  // TODO: get from clarity.microsoft.com
  ga4MeasurementId: "G-XXXXXXXXXX",     // TODO: get from Google Analytics 4

  // ── Google Apps Script web app URL (order form receiver) ──────────────────
  // After deploying apps-script.gs, paste the /exec URL here.
  appsScriptUrl: "https://script.google.com/macros/s/TODO_SCRIPT_ID/exec", // TODO

  // ── Feature flags ─────────────────────────────────────────────────────────
  features: {
    // Set to true only after the AI concept backend is live and tested
    designPage: false,
    // false = Signature moulded cakes section shows as a 'launching soon' teaser (no product cards).
    // Set true only after Anjali has made and photographed real ones, then fill catalog.custom5day
    sculptedCakes: false,
  },

  // ── AI concept API (used only when features.designPage = true) ────────────
  conceptApiUrl: "https://TODO-tunnel-hostname/api/concept", // TODO: Cloudflare Tunnel URL

};

// Freeze to prevent accidental mutation at runtime
Object.freeze(CONFIG);
Object.freeze(CONFIG.social);
Object.freeze(CONFIG.prices);
Object.freeze(CONFIG.featuredCake);
Object.freeze(CONFIG.catalog);
Object.freeze(CONFIG.about);
Object.freeze(CONFIG.hours);
Object.freeze(CONFIG.features);
