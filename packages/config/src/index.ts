// The ONE place for names, limits, prices and model settings. Nothing else may hard-code these.
// Values marked OWNER DECISION are placeholders; Claude Code must ask the owner before changing them.

export const appConfig = {
  appName: 'BaoFresh', // chosen by the owner 2026-12-24 (decision 0030)
  supportEmail: 'support@example.com', // OWNER DECISION

  stock: {
    defaultLowThresholdByDimension: { mass: 100, volume: 500, count: 2 }, // base units: g, ml, each
    expirySoonDays: 3,
  },

  household: { maxPeople: 10 },

  // OWNER DECISION (2026-12-10): above this many foods, the Home fridge shows closed categories with a count instead
  // of every food. Categories holding food that goes off within openWithinDays (or has expired) start open.
  fridgeCategories: { above: 12, openWithinDays: 1 },

  // OWNER DECISION (2026-12-02): Australia and AUD for now; more countries later.
  money: {
    country: 'Australia',
    currency: 'AUD',
    locale: 'en-AU',
  },

  // OWNER DECISION: the Upgrade screen shows this price and takes no payment.
  plans: {
    // OWNER DECISION (2026-12-03): $3.99 a month with a 14-day trial, shown only; purchases stay off.
    trialDays: 14,
    monthlyPrice: '$3.99',
    purchasesEnabled: false,
  },

  limits: {
    // OWNER DECISION: free-tier limits are undecided. Fridge screen mode is free for now (see DECISIONS.md).
    // OWNER DECISION (2026-12-02): scans are unlimited on the free tier for now; null means no limit.
    freeScansPerMonth: null as number | null,
    maxPhotosPerReceipt: 4,
    maxScanImageMegabytes: 8,
    // Safety cap on AI spend, not a plan limit: scans per household per calendar month (UTC).
    maxScansPerHouseholdPerMonth: 200,
    // Safety cap on AI spend, not a plan limit: new recipe sets per household per calendar month (UTC).
    maxRecipeRequestsPerHouseholdPerMonth: 200,
    // Safety cap on AI spend: price estimate requests per household per calendar month (UTC).
    maxPriceRequestsPerHouseholdPerMonth: 300,
    // Safety cap on AI spend: fridge photos read for the Home door look, per household per calendar month (UTC).
    maxFridgeLooksPerHouseholdPerMonth: 10,
    // Most magnets copied onto the Home door; more would crowd it.
    maxFridgeMagnets: 8,
    // Longest sticky note on the Home door (owner request 2026-12-16). The database allows the same (decision 0024).
    maxFridgeNoteLength: 80,
    // Magnets people make for the door: stickers, words and photos (owner request 2026-12-20, decision 0027).
    maxCustomFridgeMagnets: 12,
    // Longest words on a word magnet; short enough to stay a magnet, not a note.
    maxWordMagnetLength: 24,
  },

  // Short-window safety caps on the AI endpoints, per household (Milestone 6 hardening).
  burst: {
    windowMinutes: 10,
    scans: 15,
    recipeRequests: 10,
    priceRequests: 10,
    fridgeLooks: 3,
  },

  features: {
    // Local defaults; remote flags override these in production.
    fridgeScreenMode: true,
    paywall: false,
  },

  ai: {
    // Model names change; keep them here only. Check current names in Anthropic's documentation before setting.
    // OWNER DECISION (2026-12-02): start scans on the cheaper model and move up if accuracy is not good enough.
    scanModel: 'claude-haiku-5-5',
    // Extraction is simple work; low effort keeps scans fast and cheap. Raise if results are poor.
    scanEffort: 'low',
    // OWNER DECISION (2026-12-02): recipes also start on the cheaper model, same approach as scans.
    recipeModel: 'claude-haiku-5-5',
    recipeEffort: 'low',
    // Same fridge and same safety answers within this window reuse the last answer instead of paying again.
    recipeCacheHours: 6,
    promptVersion: { scan: 1, recipes: 7, prices: 1, fridgeLook: 1 },
    // Reading the fridge's colour, door style and magnets (owner request 2026-12-10). Same cheaper model as scans.
    fridgeLookModel: 'claude-haiku-5-5',
    fridgeLookEffort: 'low',
    // Typical-price estimates for items without a receipt price (owner decision 2026-12-02). Cheaper model, low effort.
    priceModel: 'claude-haiku-5-5',
    priceEffort: 'low',
    monthlySpendLimitUsd: 50, // OWNER DECISION: also set a hard limit in the Anthropic console
  },

  // OWNER DECISION (2026-12-03): recipe pictures are free Pexels stock photos of a similar dish, looked up on the
  // server (key PEXELS_API_KEY in Supabase secrets). No key means the food icons stay.
  recipePhotos: {
    provider: 'pexels',
    searchUrl: 'https://api.pexels.com/v1/search',
    // A slow photo search must not hold up recipes: give up and show the icon.
    timeoutMs: 4000,
  },

  privacy: {
    // OWNER DECISION: retention for scan images. Default: delete right after the user confirms the list.
    // OWNER DECISION (2026-12-02): never store scan photos. They are read in memory and discarded in the same request.
    scanImageRetentionHours: 0,
    // OWNER DECISION (2026-12-10, decision 0020): the fridge photo itself is never stored either; only small
    // cut-outs of the magnets are kept, in private household storage, until retaken or the household is deleted.
    fridgeMagnetsBucket: 'fridge-magnets',
  },
} as const;

export type AppConfig = typeof appConfig;
