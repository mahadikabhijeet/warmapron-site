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
  announcement: "Premium cakes ₹650 (usually ₹800) · 19% OFF",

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

  // ── Pricing (₹) ───────────────────────────────────────────────────────────
  prices: {
    // tier 'simple': ½ kg ₹500, 1 kg ₹1,000
    // tier 'premium': ½ kg ₹650, 1 kg ₹1,300
    // tier 'cheesecake': fixed ₹1,400 (6 inch only)
    // tier 'enquiry' or null: price on enquiry
    tiers: [
      { label: "1/2 kg simple",    tier: "simple",    weight: "half", price: 500  },
      { label: "1 kg simple",      tier: "simple",    weight: "full", price: 1000 },
      { label: "1/2 kg premium",   tier: "premium",   weight: "half", price: 650  },
      { label: "1 kg premium",     tier: "premium",   weight: "full", price: 1300 },
      { label: "6 inch cheesecake",tier: "cheesecake",weight: "fixed",price: 1400 },
    ],
    market: {
      premium: { half: 800, full: 1600 },
    },
    advancePercent: 50,     // 50% advance to confirm; balance paid at pickup
    deliveryCharge: null,   // delivery is NOT included in prices; pickup preferred, delivery on request (rider cost quoted on WhatsApp)
    minimumOrder: null,     // TODO: minimum order value or weight
  },

  // ── Flavours — each entry is {name, tier}.
  // tier 'simple'    → ½ kg ₹500 / 1 kg ₹1,000
  // tier 'premium'   → ½ kg ₹650 / 1 kg ₹1,300
  // tier 'cheesecake'→ fixed ₹1,400, 6 inch only
  // tier 'enquiry'   → price on enquiry (photo/fondant/special)
  // tier null        → price on enquiry (open-ended "other")
  flavours: [
    // Simple tier
    { name: "Vanilla",                       tier: "simple"    },
    { name: "Strawberry",                    tier: "simple"    },
    { name: "Pineapple",                     tier: "simple"    },
    { name: "Mango",                         tier: "simple"    },
    { name: "Mix Fruit",                     tier: "simple"    },
    { name: "Butter Scotch",                 tier: "simple"    },
    { name: "Black Forest",                  tier: "simple"    },
    { name: "White Forest",                  tier: "simple"    },
    // Premium tier
    { name: "Chocolate Truffle",             tier: "premium"   },
    { name: "Rasmalai",                      tier: "premium"   },
    { name: "Dutch Chocolate",               tier: "premium"   },
    { name: "Tiramisu",                      tier: "premium"   },
    { name: "Overload Fresh Fruit (seasonal)", tier: "premium"   },
    { name: "Kulfi Faluda",                  tier: "premium"   },
    // Cheesecake tier (6 inch only, fixed price)
    { name: "Blueberry Cheesecake",          tier: "cheesecake"},
    { name: "Strawberry Cheesecake",         tier: "cheesecake"},
    { name: "Hazelnut Chocolate Cheesecake", tier: "cheesecake"},
    // Enquiry only
    { name: "Photo printing cake",           tier: "enquiry"   },
    { name: "Photo pulling cake",            tier: "enquiry"   },
    { name: "Fondant cake",                  tier: "enquiry"   },
    { name: "Other (tell us)",               tier: null        },
  ],

  // ── Serving/size options ──────────────────────────────────────────────────
  servingOptions: [
    "1/2 kg simple flavours: ₹500",
    "1 kg simple flavours: ₹1,000",
    "1/2 kg premium flavours: ₹650",
    "1 kg premium flavours: ₹1,300",
    "6 inch cheesecake: ₹1,400",
    "1.5 kg simple flavours: ₹1,500",
    "2 kg simple flavours: ₹2,000",
    "1.5 kg premium flavours: ₹1,950",
    "2 kg premium flavours: ₹2,600",
    "3 kg or more: price on WhatsApp",
    "Tiered cake: price on WhatsApp",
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
    title: "Pineapple Cake",
    defaultFlavour: "Pineapple", // TODO: Anjali to confirm name and flavour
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
  // priceLabel: set only on simple-tier cakes ('From ₹500'); omit for all others.
  catalog: {
    ready48h: [
      {
        name: "Christmas Drip Cake", tier: "premium",
        season: true,
        priceLabel: "From ₹500",
        photo: "images/christmas-drip.jpg",
        defaultFlavour: "Chocolate Truffle",
        extraViews: [
          { label: "Side view", photo: "images/christmas-drip-side.jpg" },
        ],
      },
      {
        name: "Pink Bow Cake", tier: "premium",
        season: true,
        priceLabel: "From ₹500",
        photo: "images/pink-bow.jpg",
        defaultFlavour: "Strawberry",
        extraViews: [
          { label: "Side view", photo: "images/pink-bow-side.jpg" },
        ],
      },
      {
        name: "Pineapple Cake", tier: "simple",
        priceLabel: "From ₹500",
        photo: "images/pineapple.jpg",
        defaultFlavour: "Pineapple",
        extraViews: [
          { label: "Top view",  photo: "images/pineapple-top.jpg"  },
          { label: "Side view", photo: "images/pineapple-side.jpg" },
        ],
      },
      {
        name: "Pink Rosette Cake", tier: "premium",
        priceLabel: "From ₹500",
        photo: "images/pink-rosette.jpg",
        defaultFlavour: "Strawberry",
        extraViews: [],
      },
      {
        name: "Orange Rose Cake", tier: "premium",
        priceLabel: "From ₹500",
        photo: "images/orange-roses.jpg",
        defaultFlavour: "Mango",
        extraViews: [],
      },
    ],
    // Specials — two-tier and themed cakes. No price label; enquiry only.
    specials: [
      { name: "Rasmalai Delight", tier: "premium", photo: "images/rasmalai.jpg" },
      { name: "KitKat Ring", group: "chocolate", tier: "premium", price: { half: 900, full: 1600 }, photo: "images/kitkat-ring.jpg" },
      { name: "KitKat Overload", group: "chocolate", tier: "premium", price: { half: 900, full: 1600 }, photo: "images/kitkat-overload.jpg" },
      { name: "Chocolate Drip Heart", group: "chocolate", tier: "simple", photo: "images/anniversary-heart.jpg" },
      { name: "Hearts Anniversary", tier: "custom", photo: "images/hearts-anniversary.jpg" },
      { name: "Doll Cake Coral", tier: "custom", photo: "images/doll-orange.jpg" },
      { name: "Doll Cake Blue", tier: "custom", photo: "images/doll-blue.jpg" },
      { name: "Doll Cake Pink", tier: "custom", photo: "images/doll-pink.jpg" },
      { name: "Doll Cake Rainbow", tier: "custom", photo: "images/doll-rainbow.jpg" },
      { name: "Cream Petal", tier: "premium", photo: "images/cream-petal.jpg" },
      { name: "Blueberry Glaze", tier: "simple", photo: "images/blueberry-glaze.jpg" },
      { name: "Unicorn Two-Tier", tier: "custom", photo: "images/unicorn-two-tier.jpg" },
      { name: "Chocolate Spike Cake", group: "chocolate", tier: "premium", photo: "images/chocolate-spike.jpg" },
      { name: "Mocha Cream Cake", group: "chocolate", tier: "premium", photo: "images/mocha-cream.jpg" },
      { name: "Chocolate Lattice Cake", group: "chocolate", tier: "premium", photo: "images/chocolate-lattice.jpg" },
      { name: "Rose Chocolate Glaze", group: "chocolate", tier: "premium", photo: "images/rose-chocolate-glaze.jpg" },
      { name: "Photo Cake", tier: "custom", photo: "images/photo-cake.jpg" },
      { name: "BLACKPINK Tall Cake", tier: "custom", photo: "images/blackpink-tall-cake.jpg" },
      { name: "Red Drip Two-Tier", tier: "custom", photo: "images/red-drip-two-tier.jpg" },
      { name: "Chocolate Truffle Roses", group: "chocolate", tier: "premium", photo: "images/chocolate-truffle-roses.jpg" },
      { name: "Strawberry Glaze", tier: "simple", photo: "images/strawberry-glaze.jpg" },
      { name: "Black Forest", group: "chocolate", tier: "simple", photo: "images/black-forest.jpg" },
      { name: "Mirror Glaze", tier: "simple", photo: "images/mirror-glaze.jpg" },
      { name: "Cocoa Cream", group: "chocolate", tier: "premium", photo: "images/cocoa-cream.jpg" },
      { name: "Themed Two-Tier Cake", tier: "custom", photo: "images/special-two-tier-themed.jpg" },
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
  clarityProjectId: "zrzftceh4i",
  ga4MeasurementId: "G-EKZ27WRJFD",

  // ── Google Apps Script web app URL (order form receiver) ──────────────────
  // After deploying apps-script.gs, paste the /exec URL here.
  appsScriptUrl: "https://script.google.com/macros/s/AKfycbzC3_Xxp2_20X4JuV_n-tCK6kAzxexoaJOBHb9UQ6apu_GVaGy4LWwcvvXEkYX5YqUgbw/exec",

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
Object.freeze(CONFIG.prices.tiers);
Object.freeze(CONFIG.prices.market);
Object.freeze(CONFIG.prices.market.premium);
Object.freeze(CONFIG.featuredCake);
Object.freeze(CONFIG.catalog);
Object.freeze(CONFIG.catalog.ready48h);
Object.freeze(CONFIG.catalog.specials);
Object.freeze(CONFIG.about);
Object.freeze(CONFIG.hours);
Object.freeze(CONFIG.features);
