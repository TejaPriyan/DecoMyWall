import type {
  AllowedImageMimeType,
  CoverKey,
  GiftCategory,
  GiftPlacement,
  LayoutKey,
  MessageFontKey,
  OrnamentVariant,
  PaperStyleKey,
  ReportReason,
  ThemeKey,
  TopperKey,
} from "@/types/yearwoven";

export const BRAND_NAME = "Yearwoven";
export const BRAND_MOTTO = "Deco My Wall";
export const BRAND_TAGLINE =
  "The moments we made in 2026, the wishes we carry into 2027.";
export const MEMORY_YEAR = 2026;
export const WISH_YEAR = 2027;
export const OG_IMAGE_VERSION = "2";

export const SITE_DESCRIPTION =
  "Deco your 2026 Cozy Fairy Wall, Wish Tree, or Cozy Gift House with friends — hang 32 free shining gifts, under-tree gift boxes, chocolates, plushies, and secret 2027 wishes.";

export const CONTRIBUTION_CONSENT_NOTICE =
  "Your contribution will be visible to people who have access to this wall once it is published. Only share text or photos you have permission to share.";

export const GIFTS_ONLY_CONSENT_NOTICE =
  "Your cute gift charm and nickname will hang on this wall for everyone to admire, while your message and photos stay secret for the wall owner only. Only share text or photos you have permission to share.";

export const DEFAULT_MEMORY_PROMPT = "A moment from 2026 I still remember";
export const DEFAULT_WISH_PROMPT = "One thing I hope 2027 brings you";
export const DEFAULT_PLAN_PROMPT = "One small thing we should do together";
export const DEFAULT_OPEN_WHEN_PROMPT = "Open this when you need a reminder";
export const DEFAULT_WALL_SUBTITLE =
  "A little collection of moments from the people who met you in 2026";

export const SAMPLE_PROMPTS = [
  DEFAULT_MEMORY_PROMPT,
  DEFAULT_WISH_PROMPT,
  DEFAULT_PLAN_PROMPT,
  DEFAULT_OPEN_WHEN_PROMPT,
  DEFAULT_WALL_SUBTITLE,
] as const;

export const OPEN_WHEN_PROMPT_SUGGESTIONS = [
  "Open this when you need a reminder",
  "Open when you need encouragement",
  "Open on a quiet Sunday in 2027",
  "Open when you are starting something new",
  "Open after a long week",
] as const;

export const CONTRIBUTOR_INVITE_TEMPLATE =
  "Deco my wall — wish [name] a New Year! [link]";

export const RECIPIENT_REVEAL_TEMPLATE =
  "A little collection of moments from the people who met you in 2026, and wishes we are carrying into 2027. Open your Yearwoven memory wall here: [link]";

export function getSceneShareLabel(layoutKey?: LayoutKey): string {
  if (layoutKey === "wish_tree") return "Wish Tree";
  if (layoutKey === "memory_wall") return "Cozy Wall";
  if (layoutKey === "constellation") return "Gift House";
  return "wall";
}

export function contributorInviteText(
  name: string,
  layoutKey?: LayoutKey
): string {
  const safeName = name.trim() || "someone special";
  if (layoutKey) {
    const scene = getSceneShareLabel(layoutKey);
    return `Deco my ${scene} — wish ${safeName} a New Year!`;
  }
  return `Deco my wall — wish ${safeName} a New Year!`;
}

export function contributorInvite(
  name: string,
  link: string,
  layoutKey?: LayoutKey
): string {
  const safeLink = link.trim();
  const lead = contributorInviteText(name, layoutKey);
  return `${lead} ${safeLink}`;
}

export function recipientReveal(link: string, recipientName?: string): string {
  const safeLink = link.trim();
  const base = RECIPIENT_REVEAL_TEMPLATE.replace("[link]", safeLink);
  const trimmedName = recipientName?.trim();
  if (trimmedName) {
    return `For ${trimmedName}: ${base}`;
  }
  return base;
}

export interface ThemeMeta {
  key: ThemeKey;
  label: string;
  description: string;
  swatches: readonly [string, string, string];
}

export const THEMES: readonly ThemeMeta[] = [
  {
    key: "warm-paper",
    label: "Butter Cream",
    description:
      "Warm butter-cream paper with berry-coral buttons, cocoa ink, and honey gold.",
    swatches: ["#FFF9F2", "#E56B70", "#E9B44C"],
  },
  {
    key: "coral-dusk",
    label: "Strawberry Milk",
    description:
      "Soft blush-pink stationery with rosy ribbon accents and warm cocoa ink.",
    swatches: ["#FFF2F4", "#E56B70", "#33252C"],
  },
  {
    key: "botanical-pine",
    label: "Matcha Mint",
    description:
      "Sweet sage-vanilla cream paired with evergreen mint and warm honey gold.",
    swatches: ["#F3FAF5", "#2E6F5E", "#E9B44C"],
  },
  {
    key: "lavender-twilight",
    label: "Dreamy Lavender",
    description:
      "Soft lilac-cream stationery with pastel periwinkle accents and cozy ink.",
    swatches: ["#F6F3FC", "#7F74B8", "#33252C"],
  },
  {
    key: "midnight-lantern",
    label: "Starry Cocoa",
    description:
      "Cozy twilight-navy sky with warm butter-cream letter cards and lantern gold.",
    swatches: ["#1D2744", "#FFF9F2", "#E9B44C"],
  },
] as const;

export interface LayoutMeta {
  key: LayoutKey;
  label: string;
  shortLabel: string;
  shortDescription: string;
  description: string;
  sceneAssetPath: string;
}

export const LAYOUTS: readonly LayoutMeta[] = [
  {
    key: "memory_wall",
    label: "Cozy Fairy Wall",
    shortLabel: "Wall",
    shortDescription:
      "Clip sweets, shining plushies, and letters along twinkling fairy-light strings.",
    description:
      "A warm pastel wall strung with glowing fairy lights where every friend's gift hangs like a keepsake.",
    sceneAssetPath: "/assets/cute/cozy-wall-3d.webp",
  },
  {
    key: "wish_tree",
    label: "2026 Wish Tree",
    shortLabel: "Tree",
    shortDescription:
      "Hang shining treasures, chocolates, and gifts on a cozy 3D evergreen tree.",
    description:
      "Friends pick free shining charms, plushies, and chocolates to decorate your 2026 Wish Tree.",
    sceneAssetPath: "/assets/cute/wish-tree-3d.webp",
  },
  {
    key: "constellation",
    label: "Cozy Gift House",
    shortLabel: "House",
    shortDescription:
      "Decorate a snowy storybook cottage roofline and glowing windows with shining gifts.",
    description:
      "A warm 3D winter cottage draped in golden lights where friends hang glowing treasures and notes.",
    sceneAssetPath: "/assets/cute/cozy-house-3d.webp",
  },
] as const;

export interface CoverMeta {
  key: CoverKey;
  label: string;
  description: string;
}

export const COVERS: readonly CoverMeta[] = [
  {
    key: "woven-ribbon",
    label: "Woven Ribbon",
    description: "Interlocking pastel silk ribbons with soft letterpress borders.",
  },
  {
    key: "lantern-garland",
    label: "Lantern Garland",
    description: "Warm paper lanterns strung softly across an evening horizon.",
  },
  {
    key: "night-constellation",
    label: "Night Constellation",
    description: "Geometric stars and woven sky threads on dreamy twilight blue.",
  },
  {
    key: "pressed-leaves",
    label: "Pressed Leaves",
    description: "Botanical sprigs and cozy sage foliage on cream cotton paper.",
  },
] as const;

export interface GiftCategoryMeta {
  key: GiftCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export const GIFT_CATEGORIES: readonly GiftCategoryMeta[] = [
  {
    key: "shining",
    label: "Shining Plushies & Jewels",
    shortLabel: "Shining",
    description:
      "Free sparkling crystal bunnies, starlight bears, golden hearts, fairy jars, and velvet chocolate boxes.",
  },
  {
    key: "sweets",
    label: "Chocolates & Sweets",
    shortLabel: "Sweets",
    description: "Chocolate bars, truffle boxes, cupcakes, hot cocoa, and macarons.",
  },
  {
    key: "gifts",
    label: "Gifts & Plushies",
    shortLabel: "Gifts",
    description: "Ribbon gift boxes, cozy teddy bears, snowglobes, and knitted mittens.",
  },
  {
    key: "keepsakes",
    label: "Notes & Keepsakes",
    shortLabel: "Notes",
    description: "Heart-sealed love letters, mini Polaroids, folded notes, and sprigs.",
  },
  {
    key: "lights",
    label: "Lights & Stars",
    shortLabel: "Lights",
    description: "Glowing warm lanterns, dreamy crescent moons, and golden wish stars.",
  },
] as const;

export interface OrnamentMeta {
  key: OrnamentVariant;
  label: string;
  category: GiftCategory;
  description: string;
  accentColor: string;
  placement?: GiftPlacement;
  isShining?: boolean;
  isFree: true;
}

export const ORNAMENTS: readonly OrnamentMeta[] = [
  {
    key: "crystal-bunny",
    label: "Crystal Bunny",
    category: "shining",
    description: "Faceted rose-crystal plush bunny gleaming with a tiny golden bow.",
    accentColor: "#F2A2B8",
    isShining: true,
    isFree: true,
  },
  {
    key: "sparkle-bear",
    label: "Sparkle Bear",
    category: "shining",
    description: "Starlit honey-gold keepsake bear hugging a glowing wish heart.",
    accentColor: "#E9B44C",
    isShining: true,
    isFree: true,
  },
  {
    key: "golden-heart",
    label: "Golden Heart",
    category: "shining",
    description: "Mirror-gloss golden heart locket framed with shimmering star glints.",
    accentColor: "#F0BF5E",
    isShining: true,
    isFree: true,
  },
  {
    key: "shooting-star",
    label: "Shooting Star",
    category: "shining",
    description: "Radiant golden shooting star trailing a pastel ribbon of sparkles.",
    accentColor: "#F6CB75",
    isShining: true,
    isFree: true,
  },
  {
    key: "fairy-jar",
    label: "Fairy Light Jar",
    category: "shining",
    description: "Corked glass keepsake jar brimming with warm glowing fairy lights.",
    accentColor: "#F2D27C",
    isShining: true,
    isFree: true,
  },
  {
    key: "velvet-choco-box",
    label: "Velvet Choco Box",
    category: "shining",
    description: "Crimson velvet heart box tied with shimmering gold satin ribbon.",
    accentColor: "#C74449",
    isShining: true,
    isFree: true,
  },
  {
    key: "strawberry-choco",
    label: "Strawberry Choco",
    category: "sweets",
    description: "Pink-wrapped milk chocolate bar with a tiny berry heart.",
    accentColor: "#E56B70",
    isFree: true,
  },
  {
    key: "truffle-box",
    label: "Truffle Box",
    category: "sweets",
    description: "Heart-shaped pastel satin box filled with glossy truffles.",
    accentColor: "#D96684",
    isShining: true,
    isFree: true,
  },
  {
    key: "matcha-choco",
    label: "Matcha Choco",
    category: "sweets",
    description: "Sweet green matcha chocolate square with cream drizzle.",
    accentColor: "#5DA077",
    isFree: true,
  },
  {
    key: "chocolate-bonbon",
    label: "Caramel Bonbon",
    category: "sweets",
    description: "Foil-twisted glossy caramel chocolate candy charm.",
    accentColor: "#C87D4B",
    isFree: true,
  },
  {
    key: "strawberry-cupcake",
    label: "Berry Cupcake",
    category: "sweets",
    description: "Fluffy pink-frosted cupcake topped with a glossy strawberry.",
    accentColor: "#E87A90",
    isFree: true,
  },
  {
    key: "hot-cocoa",
    label: "Hot Cocoa Mug",
    category: "sweets",
    description: "Smiling cream mug of hot chocolate with floating marshmallows.",
    accentColor: "#9E6346",
    isFree: true,
  },
  {
    key: "caramel-macaron",
    label: "Pastel Macaron",
    category: "sweets",
    description: "Plump double lavender-peach macaron with sweet cream filling.",
    accentColor: "#B38CE0",
    isFree: true,
  },
  {
    key: "candy-lollipop",
    label: "Swirl Lollipop",
    category: "sweets",
    description: "Strawberry-and-cream swirl lollipop tied with a pastel bow.",
    accentColor: "#F07A8B",
    isFree: true,
  },
  {
    key: "crimson-gift-box",
    label: "Ruby Ribbon Box",
    category: "gifts",
    description: "Classic festive crimson present box crowned with a lush golden satin bow and tag, placed right under the scene.",
    accentColor: "#D8424D",
    placement: "floor",
    isShining: true,
    isFree: true,
  },
  {
    key: "emerald-gift-box",
    label: "Emerald Pine Box",
    category: "gifts",
    description: "Tall evergreen gift box wrapped in ivory satin ribbon with a tiny winter holly sprig, placed right under the scene.",
    accentColor: "#2F7A5F",
    placement: "floor",
    isShining: true,
    isFree: true,
  },
  {
    key: "blush-gift-box",
    label: "Blush Polka Box",
    category: "gifts",
    description: "Soft pastel rose present dotted with pearl polka dots and a puffy champagne bow, placed right under the scene.",
    accentColor: "#F09BB4",
    placement: "floor",
    isShining: true,
    isFree: true,
  },
  {
    key: "starlight-gift-box",
    label: "Starlight Night Box",
    category: "gifts",
    description: "Midnight sapphire gift box sprinkled with gold stars and topped with a star bow, placed right under the scene.",
    accentColor: "#3B5EA8",
    placement: "floor",
    isShining: true,
    isFree: true,
  },
  {
    key: "honey-gift-box",
    label: "Golden Stripe Box",
    category: "gifts",
    description: "Warm honey-gold striped keepsake box tied with a bright berry-red satin bow, placed right under the scene.",
    accentColor: "#E9B44C",
    placement: "floor",
    isShining: true,
    isFree: true,
  },
  {
    key: "lavender-gift-box",
    label: "Lilac Hatbox Gift",
    category: "gifts",
    description: "Round lavender keepsake hatbox wrapped with silver-gold silk ribbon and a tiny heart tag, placed right under the scene.",
    accentColor: "#9D8CE0",
    placement: "floor",
    isShining: true,
    isFree: true,
  },
  {
    key: "ribbon-gift-box",
    label: "Coral Bow Present",
    category: "gifts",
    description: "Plump coral-pink present wrapped with a golden satin bow, placed right under the scene.",
    accentColor: "#E56B70",
    placement: "floor",
    isShining: true,
    isFree: true,
  },
  {
    key: "plush-teddy",
    label: "Plush Teddy",
    category: "gifts",
    description: "Honey-brown plush teddy bear wearing a tiny sage scarf.",
    accentColor: "#C98D57",
    isFree: true,
  },
  {
    key: "snowglobe",
    label: "Mini Snowglobe",
    category: "gifts",
    description: "Tiny glass snowglobe holding a glowing evergreen and stars.",
    accentColor: "#6BA8C9",
    isShining: true,
    isFree: true,
  },
  {
    key: "knitted-mitten",
    label: "Knitted Mitten",
    category: "gifts",
    description: "Cozy coral-and-cream knitted mitten with a stitched heart.",
    accentColor: "#DE7964",
    isFree: true,
  },
  {
    key: "love-letter",
    label: "Love Letter",
    category: "keepsakes",
    description: "Cream stationery envelope sealed with a berry heart wax seal.",
    accentColor: "#E56B70",
    isFree: true,
  },
  {
    key: "mini-polaroid",
    label: "Mini Polaroid",
    category: "keepsakes",
    description: "Pastel instant photo frame clipped with a tiny wooden pin.",
    accentColor: "#8C7EC4",
    isFree: true,
  },
  {
    key: "folded-note",
    label: "Folded Note",
    category: "keepsakes",
    description: "Origami letterpress note tied neatly with golden twine.",
    accentColor: "#9589B3",
    isFree: true,
  },
  {
    key: "botanical-leaf",
    label: "Clover Sprig",
    category: "keepsakes",
    description: "Glossy sage clover and blossom sprig tied with ribbon.",
    accentColor: "#2E6F5E",
    isFree: true,
  },
  {
    key: "woven-medallion",
    label: "Woven Charm",
    category: "keepsakes",
    description: "Signature cream-and-gold Yearwoven braided ribbon medallion.",
    accentColor: "#D4A44C",
    isFree: true,
  },
  {
    key: "lantern",
    label: "Peach Lantern",
    category: "lights",
    description: "Plump glowing warm-peach paper lantern with a golden tassel.",
    accentColor: "#E88B68",
    isFree: true,
  },
  {
    key: "crescent",
    label: "Dreamy Moon",
    category: "lights",
    description: "Smiling pastel-gold crescent moon with a tiny dangling star.",
    accentColor: "#E9B44C",
    isFree: true,
  },
  {
    key: "star-charm",
    label: "Wish Star",
    category: "lights",
    description: "Puffy glossy golden wish star with sweet blush cheeks.",
    accentColor: "#F0B94A",
    isShining: true,
    isFree: true,
  },
] as const;

export const ORNAMENT_VARIANTS: readonly OrnamentVariant[] = ORNAMENTS.map(
  (o) => o.key
);

export interface TopperMeta {
  key: TopperKey;
  label: string;
  description: string;
}

export const TOPPERS: readonly TopperMeta[] = [
  {
    key: "star",
    label: "Golden Star",
    description: "Plump glossy golden star glowing at the crown.",
  },
  {
    key: "ribbon-bow",
    label: "Satin Ribbon Bow",
    description: "Sweet berry-pink satin bow with trailing tails.",
  },
  {
    key: "crescent",
    label: "Dreamy Crescent",
    description: "Soft honey-gold crescent moon with tiny stars.",
  },
  {
    key: "crown",
    label: "Cozy Crown",
    description: "Playful mini golden keepsake crown with pearl tips.",
  },
  {
    key: "sparkle-heart",
    label: "Sparkle Heart",
    description: "Glossy strawberry heart framed with little sparkles.",
  },
  {
    key: "snow-globe",
    label: "Cozy Snowglobe",
    description: "Glossy glass snowglobe with a glowing evergreen and golden stars.",
  },
] as const;

export const TOPPER_KEYS: readonly TopperKey[] = TOPPERS.map((t) => t.key);

export interface MessageFontMeta {
  key: MessageFontKey;
  label: string;
  sampleText: string;
  cssClass: string;
}

export const MESSAGE_FONTS: readonly MessageFontMeta[] = [
  {
    key: "handwritten",
    label: "Handwritten",
    sampleText: "Warmest wishes for 2027",
    cssClass: "yw-font-handwritten",
  },
  {
    key: "rounded",
    label: "Sweet Rounded",
    sampleText: "So glad we met in 2026",
    cssClass: "yw-font-rounded",
  },
  {
    key: "diary",
    label: "Cozy Diary",
    sampleText: "A little note to keep",
    cssClass: "yw-font-diary",
  },
  {
    key: "storybook",
    label: "Storybook",
    sampleText: "Moments to remember",
    cssClass: "yw-font-storybook",
  },
  {
    key: "neat",
    label: "Neat & Clean",
    sampleText: "Cheers to a bright 2027",
    cssClass: "yw-font-neat",
  },
] as const;

export const MESSAGE_FONT_KEYS: readonly MessageFontKey[] = MESSAGE_FONTS.map(
  (f) => f.key
);

export interface PaperStyleMeta {
  key: PaperStyleKey;
  label: string;
  cssClass: string;
  previewBg: string;
  textTone: "dark" | "light";
}

export const PAPER_STYLES: readonly PaperStyleMeta[] = [
  {
    key: "cream-lined",
    label: "Cream Notebook",
    cssClass: "yw-paper-cream-lined",
    previewBg: "#FFF9EE",
    textTone: "dark",
  },
  {
    key: "strawberry-polka",
    label: "Strawberry Polka",
    cssClass: "yw-paper-strawberry-polka",
    previewBg: "#FFF1F3",
    textTone: "dark",
  },
  {
    key: "mint-grid",
    label: "Mint Grid",
    cssClass: "yw-paper-mint-grid",
    previewBg: "#F1FAF4",
    textTone: "dark",
  },
  {
    key: "peach-gingham",
    label: "Peach Gingham",
    cssClass: "yw-paper-peach-gingham",
    previewBg: "#FFF3EA",
    textTone: "dark",
  },
  {
    key: "starry-night",
    label: "Starry Night",
    cssClass: "yw-paper-starry-night",
    previewBg: "#1F2A48",
    textTone: "light",
  },
] as const;

export const PAPER_STYLE_KEYS: readonly PaperStyleKey[] = PAPER_STYLES.map(
  (p) => p.key
);

export interface MonthMeta {
  value: number;
  short: string;
  label: string;
  yearLabel: string;
}

export const MONTHS: readonly MonthMeta[] = [
  { value: 1, short: "Jan", label: "January", yearLabel: `January ${MEMORY_YEAR}` },
  { value: 2, short: "Feb", label: "February", yearLabel: `February ${MEMORY_YEAR}` },
  { value: 3, short: "Mar", label: "March", yearLabel: `March ${MEMORY_YEAR}` },
  { value: 4, short: "Apr", label: "April", yearLabel: `April ${MEMORY_YEAR}` },
  { value: 5, short: "May", label: "May", yearLabel: `May ${MEMORY_YEAR}` },
  { value: 6, short: "Jun", label: "June", yearLabel: `June ${MEMORY_YEAR}` },
  { value: 7, short: "Jul", label: "July", yearLabel: `July ${MEMORY_YEAR}` },
  { value: 8, short: "Aug", label: "August", yearLabel: `August ${MEMORY_YEAR}` },
  { value: 9, short: "Sep", label: "September", yearLabel: `September ${MEMORY_YEAR}` },
  { value: 10, short: "Oct", label: "October", yearLabel: `October ${MEMORY_YEAR}` },
  { value: 11, short: "Nov", label: "November", yearLabel: `November ${MEMORY_YEAR}` },
  { value: 12, short: "Dec", label: "December", yearLabel: `December ${MEMORY_YEAR}` },
] as const;

export const REPORT_REASONS: readonly { value: ReportReason; label: string }[] = [
  { value: "privacy", label: "Shares personal information or photo without consent" },
  { value: "inappropriate", label: "Inappropriate or hurtful content" },
  { value: "harassment", label: "Harassment or unwelcome contact" },
  { value: "spam", label: "Spam or irrelevant promotion" },
  { value: "other", label: "Other concern for the wall creator" },
] as const;

export const MAX_PHOTOS_PER_CONTRIBUTION = 3;
export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_BATCH_WALLS = 3;

export const ALLOWED_IMAGE_MIME_TYPES: readonly AllowedImageMimeType[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const FIELD_LIMITS = {
  recipientDisplayName: 80,
  wallTitle: 120,
  relationshipNote: 240,
  prompt: 160,
  contributorDisplayName: 80,
  memoryText: 1500,
  wishText: 1000,
  sharedPlanText: 300,
  openWhenPrompt: 140,
  openWhenText: 1200,
  memoryDateLabel: 60,
  photoAltText: 240,
  reportDetails: 600,
  pinMin: 4,
  pinMax: 12,
} as const;

export function getMonthMeta(month: number | null | undefined): MonthMeta | null {
  if (!month || month < 1 || month > 12) return null;
  return MONTHS[month - 1] ?? null;
}

export function getLayoutMeta(key: LayoutKey): LayoutMeta {
  return LAYOUTS.find((l) => l.key === key) ?? LAYOUTS[0];
}

export function getOrnamentMeta(key: OrnamentVariant | string | null | undefined): OrnamentMeta {
  return (
    ORNAMENTS.find((o) => o.key === key) ??
    ORNAMENTS.find((o) => o.key === "ribbon-gift-box") ??
    ORNAMENTS[0]
  );
}

export const FLOOR_GIFT_VARIANTS: readonly OrnamentVariant[] = ORNAMENTS.filter(
  (o) => o.placement === "floor"
).map((o) => o.key);

const FLOOR_GIFT_SET = new Set<string>(FLOOR_GIFT_VARIANTS);

export function isFloorGiftVariant(
  key: OrnamentVariant | string | null | undefined
): boolean {
  return Boolean(key && FLOOR_GIFT_SET.has(key));
}

export function getGiftPlacement(
  key: OrnamentVariant | string | null | undefined
): GiftPlacement {
  return isFloorGiftVariant(key) ? "floor" : "hang";
}

export function getGiftPlacementBadge(
  key: OrnamentVariant | string | null | undefined,
  layoutKey: LayoutKey
): string {
  const isFloor = isFloorGiftVariant(key);
  if (layoutKey === "wish_tree") {
    return isFloor ? "Places under the tree" : "Hangs on the tree";
  }
  if (layoutKey === "memory_wall") {
    return isFloor ? "Places under the wall" : "Hangs on the wall";
  }
  return isFloor ? "Places by the house" : "Hangs on the house";
}

export function getFloorGiftRowTitle(layoutKey: LayoutKey): string {
  if (layoutKey === "wish_tree") return "Gift Boxes (Under the Tree)";
  if (layoutKey === "memory_wall") return "Gift Boxes (Under the Wall)";
  return "Gift Boxes (By the House)";
}

export function getMessageFontMeta(
  key: MessageFontKey | null | undefined
): MessageFontMeta {
  return MESSAGE_FONTS.find((f) => f.key === key) ?? MESSAGE_FONTS[0];
}

export function getPaperStyleMeta(
  key: PaperStyleKey | null | undefined
): PaperStyleMeta {
  return PAPER_STYLES.find((p) => p.key === key) ?? PAPER_STYLES[0];
}
