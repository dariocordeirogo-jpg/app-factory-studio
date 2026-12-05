import yaml from "js-yaml";

export interface AdUnit {
  id: string;
  type: "banner" | "interstitial" | "rewarded";
  platform: "android" | "ios" | "both";
  screen?: string;
}

export interface SubscriptionProduct {
  id: string;
  price: string;
  trialDays?: number;
}

export interface Screen {
  name: string;
  type: "home" | "list" | "detail" | "tool" | "custom";
  description?: string;
  gated?: boolean;
}

export interface AppManifest {
  name: string;
  slug: string;
  tagline?: string;
  differentiation: string;
  bundleId: { android: string; ios: string };
  theme: { seed: string };
  screens: Screen[];
  ahaMoment?: string;
  subscription: {
    entitlement: string;
    revenuecatPublicKey?: string;
    products: SubscriptionProduct[];
  };
  ads?: {
    androidAppId?: string;
    iosAppId?: string;
    units?: AdUnit[];
  };
  supportUrl?: string;
  privacyUrl?: string;
  termsUrl?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface ParseResult {
  manifest: AppManifest | null;
  errors: ValidationError[];
  warnings: string[];
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BUNDLE_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const HEX_COLOR = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const SCREEN_TYPES = ["home", "list", "detail", "tool", "custom"];
const AD_TYPES = ["banner", "interstitial", "rewarded"];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

export function parseManifest(source: string): ParseResult {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];

  let raw: unknown;
  try {
    raw = yaml.load(source);
  } catch (error) {
    return {
      manifest: null,
      errors: [{ field: "yaml", message: `Invalid YAML: ${(error as Error).message}` }],
      warnings,
    };
  }

  const root = asRecord(raw);
  if (!root) {
    return { manifest: null, errors: [{ field: "yaml", message: "The brief must be a YAML mapping." }], warnings };
  }

  const name = str(root.name);
  if (!name) errors.push({ field: "name", message: "name is required." });

  const slug = str(root.slug)?.toLowerCase();
  if (!slug) {
    errors.push({ field: "slug", message: "slug is required (kebab-case, e.g. sleep-sounds-pro)." });
  } else if (!SLUG_PATTERN.test(slug)) {
    errors.push({ field: "slug", message: "slug must be kebab-case: lowercase letters, digits, and dashes." });
  }

  const differentiation = str(root.differentiation);
  if (!differentiation) {
    errors.push({
      field: "differentiation",
      message: "differentiation is required. Store guideline 4.3 and Play spam policy need an original angle.",
    });
  } else if (differentiation.length < 20) {
    warnings.push("differentiation is short. A strong, specific angle avoids guideline 4.3 rejections.");
  }

  const bundle = asRecord(root.bundleId);
  const androidBundle = str(bundle?.android);
  const iosBundle = str(bundle?.ios);
  if (!androidBundle || !BUNDLE_PATTERN.test(androidBundle)) {
    errors.push({ field: "bundleId.android", message: "bundleId.android is required, e.g. com.yourco.appname." });
  }
  if (!iosBundle || !BUNDLE_PATTERN.test(iosBundle)) {
    errors.push({ field: "bundleId.ios", message: "bundleId.ios is required, e.g. com.yourco.appName." });
  }

  const theme = asRecord(root.theme);
  const seed = str(theme?.seed) ?? "#6750A4";
  if (!HEX_COLOR.test(seed)) {
    errors.push({ field: "theme.seed", message: "theme.seed must be a hex color like #6750A4." });
  }

  const screensRaw = Array.isArray(root.screens) ? root.screens : [];
  const screens: Screen[] = [];
  if (screensRaw.length === 0) {
    errors.push({ field: "screens", message: "at least one screen is required." });
  }
  const seenNames = new Set<string>();
  for (const entry of screensRaw) {
    const rec = asRecord(entry);
    const screenName = str(rec?.name);
    if (!screenName) {
      errors.push({ field: "screens", message: "every screen needs a name." });
      continue;
    }
    if (seenNames.has(screenName.toLowerCase())) {
      errors.push({ field: "screens", message: `duplicate screen name: ${screenName}.` });
    }
    seenNames.add(screenName.toLowerCase());
    const type = str(rec?.type) ?? "custom";
    if (!SCREEN_TYPES.includes(type)) {
      errors.push({
        field: "screens",
        message: `screen ${screenName} has unknown type "${type}". Use one of: ${SCREEN_TYPES.join(", ")}.`,
      });
    }
    screens.push({
      name: screenName,
      type: (SCREEN_TYPES.includes(type) ? type : "custom") as Screen["type"],
      description: str(rec?.description),
      gated: rec?.gated === true,
    });
  }
  if (!screens.some((screen) => screen.type === "home")) {
    warnings.push("No screen has type home. The first screen will act as home.");
  }

  const subscription = asRecord(root.subscription);
  const entitlement = str(subscription?.entitlement);
  if (!entitlement) {
    errors.push({ field: "subscription.entitlement", message: "subscription.entitlement is required, e.g. pro." });
  }
  const productsRaw = Array.isArray(subscription?.products) ? subscription?.products : [];
  const products: SubscriptionProduct[] = [];
  for (const entry of productsRaw) {
    const rec = asRecord(entry);
    const id = str(rec?.id);
    const price = str(rec?.price);
    if (!id || !price) {
      errors.push({ field: "subscription.products", message: "every product needs id and price." });
      continue;
    }
    products.push({ id, price, trialDays: typeof rec?.trialDays === "number" ? rec.trialDays : undefined });
  }
  if (products.length === 0) {
    errors.push({ field: "subscription.products", message: "at least one subscription product is required." });
  }

  const ads = asRecord(root.ads);
  const unitsRaw = Array.isArray(ads?.units) ? ads?.units : [];
  const units: AdUnit[] = [];
  for (const entry of unitsRaw) {
    const rec = asRecord(entry);
    const id = str(rec?.id);
    const type = str(rec?.type);
    if (!id || !type || !AD_TYPES.includes(type)) {
      errors.push({
        field: "ads.units",
        message: `ad units need id and type (${AD_TYPES.join(", ")}). Got id=${id ?? "missing"} type=${type ?? "missing"}.`,
      });
      continue;
    }
    units.push({
      id,
      type: type as AdUnit["type"],
      platform: (["android", "ios", "both"].includes(str(rec?.platform) ?? "") ? str(rec?.platform) : "both") as AdUnit["platform"],
      screen: str(rec?.screen),
    });
  }
  if (!str(ads?.androidAppId) || !str(ads?.iosAppId)) {
    warnings.push("AdMob app IDs missing. The ad service will be generated but disabled until you fill ads.androidAppId and ads.iosAppId.");
  }

  const gatedScreens = screens.filter((screen) => screen.gated);
  if (gatedScreens.length === 0 && screens.length > 1) {
    warnings.push("No screen is gated. Mark the paid screen with gated: true so the paywall has a job.");
  }

  if (errors.length > 0) {
    return { manifest: null, errors, warnings };
  }

  return {
    manifest: {
      name: name!,
      slug: slug!,
      tagline: str(root.tagline),
      differentiation: differentiation!,
      bundleId: { android: androidBundle!, ios: iosBundle! },
      theme: { seed },
      screens,
      ahaMoment: str(root.ahaMoment),
      subscription: {
        entitlement: entitlement!,
        revenuecatPublicKey: str(subscription?.revenuecatPublicKey),
        products,
      },
      ads: {
        androidAppId: str(ads?.androidAppId),
        iosAppId: str(ads?.iosAppId),
        units,
      },
      supportUrl: str(root.supportUrl),
      privacyUrl: str(root.privacyUrl),
      termsUrl: str(root.termsUrl),
    },
    errors,
    warnings,
  };
}

export function sampleManifest(): string {
  return `name: Sleep Sounds Pro
slug: sleep-sounds-pro
tagline: Fall asleep faster with layered nature soundscapes
differentiation: Layered mixer that blends up to three looping soundscapes with a sleep timer that fades gradually instead of cutting audio.
ahaMoment: Blend rain + thunder + wind and the timer fades the mix over 30 minutes.
bundleId:
  android: com.yourco.sleepsoundspro
  ios: com.yourco.sleepSoundsPro
theme:
  seed: "#37254D"
screens:
  - name: Home
    type: home
    description: Pick a preset mix and start the sleep timer.
  - name: Mixer
    type: tool
    description: Blend up to three looping soundscapes with per-layer volume.
    gated: true
  - name: Library
    type: list
    description: Browse and favorite all soundscapes.
subscription:
  entitlement: pro
  revenuecatPublicKey: appl_REPLACE_ME
  products:
    - id: pro_monthly
      price: "\$4.99 / month"
      trialDays: 3
    - id: pro_yearly
      price: "\$29.99 / year"
ads:
  androidAppId: ca-app-pub-REPLACE~REPLACE
  iosAppId: ca-app-pub-REPLACE~REPLACE
  units:
    - id: library_banner
      type: banner
      screen: Library
    - id: unlock_rewarded
      type: rewarded
      screen: Home
privacyUrl: https://example.com/privacy
termsUrl: https://example.com/terms
supportUrl: https://example.com/support
`;
}
