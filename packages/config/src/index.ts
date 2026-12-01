// The ONE place for names, limits, prices and model settings. Nothing else may hard-code these.
// Values marked OWNER DECISION are placeholders; Claude Code must ask the owner before changing them.

export const appConfig = {
  appName: 'Fresh', // OWNER DECISION: final name not chosen
  supportEmail: 'support@example.com', // OWNER DECISION

  stock: {
    defaultLowThresholdByDimension: { mass: 100, volume: 500, count: 2 }, // base units: g, ml, each
    expirySoonDays: 3,
  },

  household: { maxPeople: 10 },

  limits: {
    // OWNER DECISION: free-tier limits are undecided. Fridge screen mode is free for now (see DECISIONS.md).
    freeScansPerMonth: 5,
    maxPhotosPerReceipt: 4,
    maxScanImageMegabytes: 8,
  },

  features: {
    // Local defaults; remote flags override these in production.
    fridgeScreenMode: true,
    paywall: false,
  },

  ai: {
    // Model names change; keep them here only. Check current names in Anthropic's documentation before setting.
    scanModel: 'CONFIGURE_ME',
    recipeModel: 'CONFIGURE_ME',
    promptVersion: { scan: 1, recipes: 1 },
    monthlySpendLimitUsd: 50, // OWNER DECISION: also set a hard limit in the Anthropic console
  },

  privacy: {
    // OWNER DECISION: retention for scan images. Default: delete right after the user confirms the list.
    scanImageRetentionHours: 0,
  },
} as const;

export type AppConfig = typeof appConfig;
