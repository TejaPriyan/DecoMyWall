import type { LayoutKey, ThemeKey } from "@/types/yearwoven";

export interface ThreeMoodPalette {
  skyStops: readonly [string, string, string, string];
  fogHex: number;
  fogDensity: number;
  treeCoreHex: number;
  treeLeafAHex: number;
  treeLeafBHex: number;
  treeSnowCapHex: number;
  treeBaubleHexes: readonly [number, number, number, number];
  groundHex: number;
  mountainRockHex: number;
  mountainCapHex: number;
  auroraStops: readonly [string, string, string, string];
  wallpaperBase: string;
  wallpaperStripe: string;
  wallpaperDot: string;
  hemiSkyHex: number;
  hemiGroundHex: number;
  rimLightHex: number;
  moonTintHex: number;
}

export interface WallAtmosphereMeta {
  key: ThemeKey;
  label: string;
  shortLabel: string;
  treeMoodLabel: string;
  description: string;
  previewSwatches: readonly [string, string, string];
  skyTop: string;
  skyMid: string;
  skyLow: string;
  skyBottom: string;
  glowA: string;
  glowB: string;
  headerBg: string;
  headerScrolledBg: string;
  accentGold: string;
  /** Subtle CSS filter applied to the 2D Tree/Wall/House artwork so it harmonizes with the chosen mood. */
  scene2dFilter: Record<LayoutKey, string>;
  /** Soft radial tint glaze laid gently over 2D scene artwork for atmospheric unity. */
  scene2dGlaze: Record<LayoutKey, string>;
  three: ThreeMoodPalette;
}

export const WALL_ATMOSPHERE_ORDER: readonly ThemeKey[] = [
  "midnight-lantern",
  "botanical-pine",
  "coral-dusk",
  "lavender-twilight",
  "warm-paper",
] as const;

export const WALL_ATMOSPHERES: Record<ThemeKey, WallAtmosphereMeta> = {
  "midnight-lantern": {
    key: "midnight-lantern",
    label: "Moonlit Snow",
    shortLabel: "Snow",
    treeMoodLabel: "Snowy White Tree",
    description:
      "Starry midnight-blue winter sky with a glowing moon and frosty white tree.",
    previewSwatches: ["#0B203B", "#1A426B", "#EDF3FF"],
    skyTop: "#061326",
    skyMid: "#0E2747",
    skyLow: "#193E64",
    skyBottom: "#0A1B33",
    glowA: "rgba(255, 241, 206, 0.22)",
    glowB: "rgba(116, 179, 232, 0.24)",
    headerBg: "rgba(6, 19, 38, 0.58)",
    headerScrolledBg: "rgba(8, 24, 46, 0.92)",
    accentGold: "#ebd399",
    scene2dFilter: {
      wish_tree: "saturate(0.32) brightness(1.18) contrast(1.04) hue-rotate(8deg)",
      memory_wall: "saturate(0.84) brightness(0.92) contrast(1.03) hue-rotate(-6deg)",
      constellation: "saturate(1.02) brightness(0.98) contrast(1.04)",
    },
    scene2dGlaze: {
      wish_tree:
        "radial-gradient(circle at 50% 44%, rgba(232, 242, 255, 0.14) 0%, rgba(12, 34, 62, 0.22) 72%, rgba(6, 19, 38, 0.42) 100%)",
      memory_wall:
        "radial-gradient(circle at 50% 45%, rgba(178, 208, 245, 0.08) 0%, rgba(11, 29, 54, 0.34) 85%)",
      constellation:
        "radial-gradient(circle at 75% 18%, rgba(255, 242, 208, 0.16) 0%, rgba(8, 22, 42, 0.18) 78%)",
    },
    three: {
      skyStops: ["#061326", "#102D50", "#1E4970", "#0A1B33"],
      fogHex: 0x0f2a4a,
      fogDensity: 0.015,
      treeCoreHex: 0xc5d5e8,
      treeLeafAHex: 0xf4f8ff,
      treeLeafBHex: 0xdce6f5,
      treeSnowCapHex: 0xffffff,
      treeBaubleHexes: [0xd94852, 0xf2c252, 0x6ea8eb, 0xf5d7e3],
      groundHex: 0xaec6e2,
      mountainRockHex: 0x26466d,
      mountainCapHex: 0xf2f7ff,
      auroraStops: [
        "rgba(116, 184, 255, 0)",
        "rgba(130, 214, 255, 0.28)",
        "rgba(205, 232, 255, 0.18)",
        "rgba(116, 184, 255, 0)",
      ],
      wallpaperBase: "#1d3554",
      wallpaperStripe: "#274368",
      wallpaperDot: "rgba(244, 231, 198, 0.65)",
      hemiSkyHex: 0xdfefff,
      hemiGroundHex: 0x5c687a,
      rimLightHex: 0x9ac8ff,
      moonTintHex: 0xfff3d4,
    },
  },
  "botanical-pine": {
    key: "botanical-pine",
    label: "Aurora Pine",
    shortLabel: "Pine",
    treeMoodLabel: "Classic Pine Tree",
    description:
      "Deep northern-lights pine sky with glowing emerald aurora and classic evergreen.",
    previewSwatches: ["#071E1C", "#184E44", "#7BE0BD"],
    skyTop: "#051615",
    skyMid: "#0B2926",
    skyLow: "#14423C",
    skyBottom: "#071D1B",
    glowA: "rgba(96, 224, 180, 0.18)",
    glowB: "rgba(210, 181, 121, 0.18)",
    headerBg: "rgba(5, 22, 21, 0.58)",
    headerScrolledBg: "rgba(7, 29, 27, 0.92)",
    accentGold: "#e4ca90",
    scene2dFilter: {
      wish_tree: "saturate(1.04) brightness(0.96) contrast(1.03)",
      memory_wall: "saturate(0.9) brightness(0.94) contrast(1.02)",
      constellation: "saturate(1.02) brightness(0.98)",
    },
    scene2dGlaze: {
      wish_tree:
        "radial-gradient(circle at 50% 42%, rgba(124, 226, 190, 0.08) 0%, rgba(8, 30, 27, 0.24) 85%)",
      memory_wall:
        "radial-gradient(circle at 50% 45%, rgba(210, 181, 121, 0.08) 0%, rgba(7, 29, 27, 0.34) 86%)",
      constellation:
        "radial-gradient(circle at 50% 25%, rgba(92, 220, 182, 0.12) 0%, rgba(6, 24, 22, 0.2) 82%)",
    },
    three: {
      skyStops: ["#051615", "#0C2D2A", "#194C45", "#071D1B"],
      fogHex: 0x0c2c29,
      fogDensity: 0.015,
      treeCoreHex: 0x224d38,
      treeLeafAHex: 0x3b7b56,
      treeLeafBHex: 0x2d6646,
      treeSnowCapHex: 0xf1f6ff,
      treeBaubleHexes: [0xd8414b, 0xf0b93c, 0x4f8fe0, 0xe878a8],
      groundHex: 0x8fa9cc,
      mountainRockHex: 0x224852,
      mountainCapHex: 0xe6effc,
      auroraStops: [
        "rgba(90, 118, 255, 0)",
        "rgba(78, 224, 182, 0.4)",
        "rgba(120, 212, 232, 0.24)",
        "rgba(70, 224, 176, 0)",
      ],
      wallpaperBase: "#2b5247",
      wallpaperStripe: "#366457",
      wallpaperDot: "rgba(243, 226, 196, 0.62)",
      hemiSkyHex: 0xd5e6ff,
      hemiGroundHex: 0x5c4a3c,
      rimLightHex: 0x7fd8c4,
      moonTintHex: 0xfff4da,
    },
  },
  "coral-dusk": {
    key: "coral-dusk",
    label: "Blush Rose",
    shortLabel: "Rose",
    treeMoodLabel: "Blush Rose Tree",
    description:
      "Soft velvet rose-plum twilight sky with a frosted sakura-blush tree.",
    previewSwatches: ["#261221", "#542642", "#F4B8C9"],
    skyTop: "#1C0D1A",
    skyMid: "#36192E",
    skyLow: "#532742",
    skyBottom: "#21101F",
    glowA: "rgba(248, 173, 194, 0.22)",
    glowB: "rgba(242, 200, 132, 0.18)",
    headerBg: "rgba(28, 13, 26, 0.58)",
    headerScrolledBg: "rgba(35, 16, 32, 0.92)",
    accentGold: "#f2d39c",
    scene2dFilter: {
      wish_tree: "hue-rotate(188deg) saturate(0.95) brightness(1.06) contrast(1.02)",
      memory_wall: "saturate(1.04) brightness(0.96) contrast(1.02)",
      constellation: "hue-rotate(308deg) saturate(0.92) brightness(0.98)",
    },
    scene2dGlaze: {
      wish_tree:
        "radial-gradient(circle at 50% 44%, rgba(255, 204, 220, 0.14) 0%, rgba(56, 22, 44, 0.24) 84%)",
      memory_wall:
        "radial-gradient(circle at 50% 45%, rgba(255, 214, 214, 0.08) 0%, rgba(36, 16, 30, 0.28) 88%)",
      constellation:
        "radial-gradient(circle at 50% 24%, rgba(248, 176, 202, 0.16) 0%, rgba(30, 14, 26, 0.22) 84%)",
    },
    three: {
      skyStops: ["#1C0D1A", "#381B31", "#592B47", "#21101F"],
      fogHex: 0x381b31,
      fogDensity: 0.015,
      treeCoreHex: 0xb96883,
      treeLeafAHex: 0xf4bdcd,
      treeLeafBHex: 0xe399b0,
      treeSnowCapHex: 0xfff4f8,
      treeBaubleHexes: [0xfff0c2, 0xe85a76, 0xf7d08a, 0xffffff],
      groundHex: 0xc2a4be,
      mountainRockHex: 0x55314f,
      mountainCapHex: 0xfceef5,
      auroraStops: [
        "rgba(255, 152, 196, 0)",
        "rgba(250, 164, 192, 0.34)",
        "rgba(255, 206, 154, 0.22)",
        "rgba(255, 152, 196, 0)",
      ],
      wallpaperBase: "#6b3c4d",
      wallpaperStripe: "#7d495b",
      wallpaperDot: "rgba(255, 238, 222, 0.65)",
      hemiSkyHex: 0xffe0eb,
      hemiGroundHex: 0x6b4754,
      rimLightHex: 0xffb3cf,
      moonTintHex: 0xfff0dd,
    },
  },
  "lavender-twilight": {
    key: "lavender-twilight",
    label: "Starry Lavender",
    shortLabel: "Lilac",
    treeMoodLabel: "Lilac Frost Tree",
    description:
      "Enchanted indigo-lilac winter sky with silver starlight and a frosted lilac tree.",
    previewSwatches: ["#141232", "#312B6B", "#D6D1F7"],
    skyTop: "#100E28",
    skyMid: "#1F1B4A",
    skyLow: "#332E6E",
    skyBottom: "#141230",
    glowA: "rgba(188, 178, 255, 0.22)",
    glowB: "rgba(244, 214, 156, 0.16)",
    headerBg: "rgba(16, 14, 40, 0.58)",
    headerScrolledBg: "rgba(20, 18, 48, 0.92)",
    accentGold: "#ebd49d",
    scene2dFilter: {
      wish_tree: "hue-rotate(96deg) saturate(0.75) brightness(1.08) contrast(1.03)",
      memory_wall: "hue-rotate(-14deg) saturate(0.88) brightness(0.93)",
      constellation: "hue-rotate(36deg) saturate(0.95) brightness(0.98)",
    },
    scene2dGlaze: {
      wish_tree:
        "radial-gradient(circle at 50% 44%, rgba(214, 208, 255, 0.14) 0%, rgba(26, 22, 64, 0.24) 84%)",
      memory_wall:
        "radial-gradient(circle at 50% 45%, rgba(196, 188, 245, 0.1) 0%, rgba(20, 18, 48, 0.34) 86%)",
      constellation:
        "radial-gradient(circle at 50% 24%, rgba(186, 178, 255, 0.16) 0%, rgba(18, 16, 44, 0.22) 82%)",
    },
    three: {
      skyStops: ["#100E28", "#221E52", "#373276", "#141230"],
      fogHex: 0x221e52,
      fogDensity: 0.015,
      treeCoreHex: 0x6f69a3,
      treeLeafAHex: 0xd9d5f5,
      treeLeafBHex: 0xbcb6e8,
      treeSnowCapHex: 0xf7f6ff,
      treeBaubleHexes: [0xf0c259, 0xe88ab8, 0x8db9ff, 0xf6f3ff],
      groundHex: 0xa6a5d4,
      mountainRockHex: 0x39356e,
      mountainCapHex: 0xf0efff,
      auroraStops: [
        "rgba(164, 146, 255, 0)",
        "rgba(182, 162, 255, 0.34)",
        "rgba(136, 204, 255, 0.22)",
        "rgba(164, 146, 255, 0)",
      ],
      wallpaperBase: "#353162",
      wallpaperStripe: "#423e75",
      wallpaperDot: "rgba(246, 236, 210, 0.64)",
      hemiSkyHex: 0xe6e4ff,
      hemiGroundHex: 0x575275,
      rimLightHex: 0xbcb4ff,
      moonTintHex: 0xf8f3e4,
    },
  },
  "warm-paper": {
    key: "warm-paper",
    label: "Cozy Cocoa",
    shortLabel: "Cocoa",
    treeMoodLabel: "Golden Frosted Pine",
    description:
      "Warm candlelight cocoa-amber evening glow with honey-gold lights and frosted pine.",
    previewSwatches: ["#1F1619", "#462E29", "#F0C571"],
    skyTop: "#181115",
    skyMid: "#2E1E1F",
    skyLow: "#452D28",
    skyBottom: "#1B1316",
    glowA: "rgba(244, 198, 114, 0.22)",
    glowB: "rgba(229, 134, 112, 0.16)",
    headerBg: "rgba(24, 17, 21, 0.58)",
    headerScrolledBg: "rgba(29, 20, 23, 0.92)",
    accentGold: "#f0cc84",
    scene2dFilter: {
      wish_tree: "sepia(0.12) saturate(1.06) brightness(0.98) contrast(1.02)",
      memory_wall: "saturate(1.02) brightness(0.97) contrast(1.02)",
      constellation: "sepia(0.1) saturate(1.05) brightness(0.98)",
    },
    scene2dGlaze: {
      wish_tree:
        "radial-gradient(circle at 50% 42%, rgba(255, 224, 166, 0.12) 0%, rgba(32, 20, 20, 0.24) 84%)",
      memory_wall:
        "radial-gradient(circle at 50% 46%, rgba(255, 228, 186, 0.08) 0%, rgba(30, 19, 20, 0.26) 88%)",
      constellation:
        "radial-gradient(circle at 50% 30%, rgba(255, 214, 148, 0.14) 0%, rgba(27, 18, 20, 0.22) 82%)",
    },
    three: {
      skyStops: ["#181115", "#322021", "#4A302A", "#1B1316"],
      fogHex: 0x301f20,
      fogDensity: 0.014,
      treeCoreHex: 0x2c5641,
      treeLeafAHex: 0x4b8263,
      treeLeafBHex: 0x396c51,
      treeSnowCapHex: 0xfff8ed,
      treeBaubleHexes: [0xd9484e, 0xf5c351, 0xe88b68, 0xfff0c8],
      groundHex: 0xb5a69e,
      mountainRockHex: 0x4a3838,
      mountainCapHex: 0xfbf2e8,
      auroraStops: [
        "rgba(246, 184, 108, 0)",
        "rgba(246, 196, 118, 0.3)",
        "rgba(232, 134, 112, 0.2)",
        "rgba(246, 184, 108, 0)",
      ],
      wallpaperBase: "#684843",
      wallpaperStripe: "#78554f",
      wallpaperDot: "rgba(255, 240, 214, 0.64)",
      hemiSkyHex: 0xffe9cc,
      hemiGroundHex: 0x6f513d,
      rimLightHex: 0xffc88a,
      moonTintHex: 0xfff2cc,
    },
  },
};

export function getWallAtmosphere(
  themeKey?: ThemeKey | string | null
): WallAtmosphereMeta {
  if (
    themeKey === "midnight-lantern" ||
    themeKey === "botanical-pine" ||
    themeKey === "coral-dusk" ||
    themeKey === "lavender-twilight" ||
    themeKey === "warm-paper"
  ) {
    return WALL_ATMOSPHERES[themeKey];
  }
  return WALL_ATMOSPHERES["midnight-lantern"];
}

export const WALL_ATMOSPHERE_LIST: readonly WallAtmosphereMeta[] =
  WALL_ATMOSPHERE_ORDER.map((key) => WALL_ATMOSPHERES[key]);

/**
 * Clean, iconic stage heading matching DecoMyTree's minimal style:
 * e.g. "Teja's tree", "Teja's wall", "Teja's house".
 */
export function getSceneStageTitle(
  recipientDisplayName: string,
  layoutKey: LayoutKey
): string {
  const safeName = recipientDisplayName.trim() || "Friend";
  const noun =
    layoutKey === "wish_tree"
      ? "tree"
      : layoutKey === "memory_wall"
        ? "wall"
        : "house";
  const possessive = /['’]s$/i.test(safeName) ? safeName : `${safeName}'s`;
  return `${possessive} ${noun}`;
}

/**
 * Builds the seamless full-bleed background CSS variables for a wall mood + scene.
 * Wall (`memory_wall`) shifts to a cozier room-hearth warmth while Tree and House
 * render deep open winter night skies so every scene has its own distinct backdrop.
 */
export function getWallAtmosphereCssVars(
  themeKey: ThemeKey | string | null | undefined,
  layoutKey: LayoutKey
): Record<string, string> {
  const mood = getWallAtmosphere(themeKey);

  // Give Cozy Fairy Wall its own distinct warm twilight room backdrop harmonious with the mood
  if (layoutKey === "memory_wall") {
    const wallOverrides: Record<
      ThemeKey,
      { top: string; mid: string; low: string; bottom: string }
    > = {
      "midnight-lantern": {
        top: "#0c192d",
        mid: "#182c48",
        low: "#213858",
        bottom: "#0e1d33",
      },
      "botanical-pine": {
        top: "#0b201c",
        mid: "#173731",
        low: "#224a42",
        bottom: "#0d231f",
      },
      "coral-dusk": {
        top: "#291421",
        mid: "#4a2437",
        low: "#613347",
        bottom: "#2a1522",
      },
      "lavender-twilight": {
        top: "#181534",
        mid: "#2b2756",
        low: "#3c3770",
        bottom: "#1a1738",
      },
      "warm-paper": {
        top: "#26191a",
        mid: "#452c2b",
        low: "#5d3d39",
        bottom: "#271a1b",
      },
    };
    const w = wallOverrides[mood.key];
    return {
      "--yw-sky-top": w.top,
      "--yw-sky-mid": w.mid,
      "--yw-sky-low": w.low,
      "--yw-sky-bottom": w.bottom,
      "--yw-sky-glow-a": mood.glowA,
      "--yw-sky-glow-b": mood.glowB,
      "--yw-header-fade": w.top,
      "--yw-header-scrolled": mood.headerScrolledBg,
    };
  }

  return {
    "--yw-sky-top": mood.skyTop,
    "--yw-sky-mid": mood.skyMid,
    "--yw-sky-low": mood.skyLow,
    "--yw-sky-bottom": mood.skyBottom,
    "--yw-sky-glow-a": mood.glowA,
    "--yw-sky-glow-b": mood.glowB,
    "--yw-header-fade": mood.skyTop,
    "--yw-header-scrolled": mood.headerScrolledBg,
  };
}
