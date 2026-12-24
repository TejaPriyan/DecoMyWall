import * as THREE from 'three';
import type { LayoutKey } from '@/types/yearwoven';
import { SNOW_HEX, type SceneKit } from './context';

const PI = Math.PI;
const TAU = PI * 2;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

interface TreeFoliageMaterials {
  core: THREE.MeshStandardMaterial;
  leafA: THREE.MeshStandardMaterial;
  leafB: THREE.MeshStandardMaterial;
  snowCap: THREE.MeshStandardMaterial;
}

function addPine(
  kit: SceneKit,
  parent: THREE.Object3D,
  x: number,
  z: number,
  scale: number,
  detailed: boolean,
  customMats?: TreeFoliageMaterials
): void {
  const g = kit.group(parent, x, 0, z, scale);
  kit.cyl(g, 0x6b4029, 0, 0.6, 0, 0.14, 0.19, 1.2, 12);
  const tiers = detailed ? 7 : 4;
  const coreMat: number | THREE.Material = customMats ? customMats.core : 0x26543d;
  const leafAMat: number | THREE.Material = customMats ? customMats.leafA : 0x3b7b56;
  const leafBMat: number | THREE.Material = customMats ? customMats.leafB : 0x2d6646;
  const snowMat: number | THREE.Material = customMats ? customMats.snowCap : SNOW_HEX;

  for (let i = 0; i < tiers; i += 1) {
    const f = i / (tiers - 1);
    const y = 1.1 + f * 2;
    const r = 1.2 - f * 0.95;
    const n = detailed ? Math.round(r * 13) + 5 : 8;
    kit.cyl(g, coreMat, 0, y + 0.16, 0, r * 0.12, r * 0.84, 0.5, 12);

    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * TAU + i * 0.4;
      const leaf = kit.ball(
        g,
        k % 2 ? leafAMat : leafBMat,
        Math.cos(a) * r * 0.74,
        y,
        Math.sin(a) * r * 0.74,
        r * 0.32 + 0.07,
        0.115,
        0.17 + r * 0.07
      );
      leaf.rotation.set(0, -a, -0.48);
      if (k % 2 === 0) {
        kit.ball(leaf, snowMat, 0.2, 0.56, 0, 0.58, 0.5, 0.64, kit.lowBallGeo);
      }
    }
  }
}

function addFloorGift(
  kit: SceneKit,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  boxHex: number,
  ribbonHex: number
): void {
  const h = kit.group(parent, x, y, z, scale);
  h.rotation.y = x * 0.4;
  kit.box(h, boxHex, 0, 0.2, 0, 0.4, 0.4, 0.4);
  kit.box(h, ribbonHex, 0, 0.2, 0, 0.42, 0.41, 0.08);
  kit.box(h, ribbonHex, 0, 0.2, 0, 0.08, 0.41, 0.42);
  kit.bow(h, 0, 0.45, 0, ribbonHex, 0.5);
}

export interface DioramaMoodMaterials {
  treeCoreMat: THREE.MeshStandardMaterial;
  treeLeafAMat: THREE.MeshStandardMaterial;
  treeLeafBMat: THREE.MeshStandardMaterial;
  treeSnowCapMat: THREE.MeshStandardMaterial;
  treeBaubleMats: THREE.MeshStandardMaterial[];
  groundMat: THREE.MeshStandardMaterial;
  mountainRockMat: THREE.MeshStandardMaterial;
  mountainCapMat: THREE.MeshStandardMaterial;
  moonMat: THREE.MeshBasicMaterial;
}

export interface BuiltDioramas {
  scenes: Record<LayoutKey, THREE.Group>;
  staticFloorProps: Record<LayoutKey, THREE.Group>;
  outdoor: THREE.Group;
  snowPoints: THREE.Points;
  snowPositions: Float32Array;
  snowGeo: THREE.BufferGeometry;
  topperHeights: Record<LayoutKey, number>;
  moodMaterials: DioramaMoodMaterials;
}

export interface SceneCameraFit {
  targetY: number;
  width: number;
  height: number;
  defaultPitch: number;
  minYaw: number;
  maxYaw: number;
}

export const SCENE_CAMERA_FITS: Record<LayoutKey, SceneCameraFit> = {
  memory_wall: {
    targetY: 1.56,
    width: 4.18,
    height: 5.55,
    defaultPitch: 0.06,
    minYaw: -0.68,
    maxYaw: 0.68,
  },
  wish_tree: {
    targetY: 1.78,
    width: 3.78,
    height: 5.38,
    defaultPitch: 0.14,
    minYaw: -Infinity,
    maxYaw: Infinity,
  },
  constellation: {
    targetY: 1.18,
    width: 5.1,
    height: 5.18,
    defaultPitch: 0.18,
    minYaw: -Infinity,
    maxYaw: Infinity,
  },
};

export interface HangSlot {
  x: number;
  y: number;
  z: number;
}

export interface FloorSlot {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
}

/**
 * Four curated grounded floor slots per diorama placed cleanly beneath the Wish Tree,
 * along the Cozy Fairy Wall wooden shelf table, and in the snowy front yard of the Cozy Gift House.
 */
export const THREE_FLOOR_SLOTS: Record<LayoutKey, readonly FloorSlot[]> = {
  wish_tree: [
    { x: -1.14, y: -0.04, z: 0.78, rotY: 0.28, scale: 1.02 },
    { x: -0.44, y: -0.05, z: 1.28, rotY: 0.12, scale: 0.96 },
    { x: 0.44, y: -0.05, z: 1.28, rotY: -0.14, scale: 0.96 },
    { x: 1.14, y: -0.04, z: 0.78, rotY: -0.3, scale: 1.02 },
  ],
  memory_wall: [
    { x: -1.18, y: -0.46, z: 0.86, rotY: 0.18, scale: 0.98 },
    { x: -0.39, y: -0.46, z: 0.94, rotY: 0.06, scale: 0.94 },
    { x: 0.39, y: -0.46, z: 0.94, rotY: -0.08, scale: 0.94 },
    { x: 1.18, y: -0.46, z: 0.86, rotY: -0.2, scale: 0.98 },
  ],
  constellation: [
    { x: -1.38, y: -0.32, z: 2.46, rotY: 0.22, scale: 0.96 },
    { x: -0.48, y: -0.34, z: 2.58, rotY: 0.08, scale: 0.92 },
    { x: 0.48, y: -0.34, z: 2.58, rotY: -0.08, scale: 0.92 },
    { x: 1.38, y: -0.32, z: 2.46, rotY: -0.22, scale: 0.96 },
  ],
};

export const THREE_HANG_SLOTS: Record<LayoutKey, readonly HangSlot[]> = {
  memory_wall: Array.from({ length: 12 }, (_, i) => {
    const x = [-0.78, -0.26, 0.26, 0.78][i % 4];
    const rowY = [2.72, 1.92, 1.12][i >> 2];
    return {
      x,
      y: rowY - 0.22 * (1 - (x / 1.1) ** 2) - 0.24,
      z: 0.34,
    };
  }),
  wish_tree: (
    [
      [0, 2.95],
      [-0.68, 2.35],
      [0, 2.35],
      [0.68, 2.35],
      [-0.95, 1.75],
      [-0.32, 1.75],
      [0.32, 1.75],
      [0.95, 1.75],
      [-1.08, 1.16],
      [-0.36, 1.16],
      [0.36, 1.16],
      [1.08, 1.16],
    ] as const
  ).map(([x, y]) => ({
    x,
    y,
    z: Math.sqrt(Math.max(0, (1.58 - (y - 1.08) * 0.514) ** 2 - x * x)) + 0.08,
  })),
  constellation: [
    // 5 along the cozy roofline garland
    { x: -1.02, y: 1.42, z: 1.34 },
    { x: -0.53, y: 1.72, z: 1.32 },
    { x: 0, y: 2.02, z: 1.32 },
    { x: 0.53, y: 1.72, z: 1.32 },
    { x: 1.02, y: 1.42, z: 1.34 },
    // 7 along the front fairy wire between wooden posts
    ...Array.from({ length: 7 }, (_, i) => {
      const x = -1.38 + i * 0.46;
      return {
        x,
        y: 0.9 + 0.21 * (x / 1.95) ** 2 - 0.22,
        z: 1.62,
      };
    }),
  ],
};

export function buildDioramas(kit: SceneKit, scene: THREE.Scene): BuiltDioramas {
  const rand = createSeededRandom(77319);

  const wallGroup = kit.group(scene);
  const treeGroup = kit.group(scene);
  const houseGroup = kit.group(scene);
  const treeStaticFloor = kit.group(treeGroup);
  const wallStaticFloor = kit.group(wallGroup);
  const houseStaticFloor = kit.group(houseGroup);

  // --- 1. WISH TREE ---
  const treeCoreMat = kit.makeMat(0x26543d, {
    bumpMap: kit.textures.clayNoise,
    bumpScale: 0.0042,
    roughness: 0.74,
  });
  const treeLeafAMat = kit.makeMat(0x3b7b56, {
    bumpMap: kit.textures.clayNoise,
    bumpScale: 0.0042,
    roughness: 0.72,
  });
  const treeLeafBMat = kit.makeMat(0x2d6646, {
    bumpMap: kit.textures.clayNoise,
    bumpScale: 0.0042,
    roughness: 0.76,
  });
  const treeSnowCapMat = kit.makeMat(SNOW_HEX, {
    bumpMap: kit.textures.clayNoise,
    bumpScale: 0.0036,
    roughness: 0.7,
  });

  kit.ball(treeGroup, SNOW_HEX, 0, -0.5, 0, 2.35, 0.5, 2.35);
  const potProfile = [
    [0, 0],
    [0.42, 0],
    [0.54, 0.54],
    [0.63, 0.55],
    [0.63, 0.69],
    [0.5, 0.7],
    [0.48, 0.6],
  ].map(([vx, vy]) => new THREE.Vector2(vx, vy));
  const potGeo = kit.trackGeo(new THREE.LatheGeometry(potProfile, 32));
  kit.add(treeGroup, potGeo, 0xe8d9be, 0, 0, 0);
  kit.cyl(treeGroup, 0x4a2f1f, 0, 0.61, 0, 0.5, 0.5, 0.04, 24);
  addPine(kit, treeGroup, 0, 0, 1, true, {
    core: treeCoreMat,
    leafA: treeLeafAMat,
    leafB: treeLeafBMat,
    snowCap: treeSnowCapMat,
  });

  const treeSpiral: Array<[number, number, number]> = [];
  for (let i = 0; i <= 56; i += 1) {
    const f = i / 56;
    const q = f * TAU * 4;
    const r = 1.36 - f * 1.08;
    treeSpiral.push([Math.cos(q) * r, 1.08 + f * 2.1, Math.sin(q) * r]);
  }
  kit.lights(treeGroup, treeSpiral, 54);

  const shinyBaubles = [0xd8414b, 0xf0b93c, 0x4f8fe0, 0xe878a8].map((hex) =>
    kit.makeMat(hex, { metalness: 0.55, roughness: 0.18 })
  );
  for (let i = 0; i < 40; i += 1) {
    const f = (i + 0.5) / 40;
    const q = i * 2.4;
    const r = 1.35 - f * 1.08;
    kit.ball(treeGroup, shinyBaubles[i % 4], Math.cos(q) * r, 1 + f * 2.1, Math.sin(q) * r, 0.068);
  }
  addFloorGift(kit, treeStaticFloor, -0.95, -0.04, 0.6, 1, 0xc6444b, 0xf2d08a);
  addFloorGift(kit, treeStaticFloor, 0.95, -0.04, 0.55, 0.85, 0x2f6d5c, 0xf6efe2);
  addFloorGift(kit, treeStaticFloor, 0.45, -0.04, 1.05, 0.65, 0xe89ab5, 0xfff3d6);
  addFloorGift(kit, treeGroup, -0.35, -0.04, -1.1, 0.9, 0x4f6fb5, 0xf2d08a);

  // --- 2. COZY GIFT HOUSE ---
  kit.ball(houseGroup, SNOW_HEX, 0, -0.6, 0, 3.1, 0.6, 3.1);
  kit.box(houseGroup, 0xe9d3a8, 0, 0.7, 0, 2.2, 1.4, 1.7);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.1, 0);
  gableShape.lineTo(1.1, 0);
  gableShape.lineTo(0, 0.9);
  const gableGeo = kit.trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 1.7, bevelEnabled: false }));
  kit.add(houseGroup, gableGeo, 0xe9d3a8, 0, 1.4, -0.85);

  for (const d of [-1, 1] as const) {
    const slope = kit.group(houseGroup, 0, 2.33, 0);
    slope.rotation.z = -d * 0.686;
    kit.box(slope, 0x77352a, d * 0.85, 0.03, 0, 1.7, 0.1, 2.05);
    for (let i = 0; i < 8; i += 1) {
      for (let k = 0; k < 10; k += 1) {
        kit.ball(
          slope,
          (i + k) % 3 ? 0x9c4a36 : 0x8a3f30,
          d * (0.18 + i * 0.2),
          0.1,
          -0.9 + k * 0.19 + (i % 2) * 0.08,
          0.15,
          0.045,
          0.1,
          kit.lowBallGeo
        );
      }
    }
    for (let k = 0; k < 11; k += 1) {
      kit.ball(
        slope,
        SNOW_HEX,
        d * 1.68,
        0.11,
        -0.95 + k * 0.19,
        0.135,
        0.085 + rand() * 0.04,
        0.125,
        kit.lowBallGeo
      );
    }
  }
  for (let k = 0; k < 11; k += 1) {
    kit.ball(houseGroup, SNOW_HEX, 0, 2.45, -0.95 + k * 0.19, 0.2, 0.11 + rand() * 0.045, 0.14, kit.lowBallGeo);
  }

  // Chimney + smoke puffs
  kit.box(houseGroup, 0xb98a62, 0.62, 2.1, -0.3, 0.3, 0.85, 0.3);
  for (let j = 0; j < 5; j += 1) {
    kit.box(houseGroup, 0x87583b, 0.62, 1.9 + j * 0.14, -0.3, 0.31, 0.02, 0.31);
  }
  kit.ball(houseGroup, SNOW_HEX, 0.62, 2.55, -0.3, 0.23, 0.09, 0.23);
  const smokeMat = kit.makeMat(0xffffff, { transparent: true, opacity: 0.68, roughness: 0.95 });
  for (let i = 0; i < 5; i += 1) {
    const puff = kit.ball(houseGroup, smokeMat, 0.62, 2.7 + i * 0.22, -0.3, 0.1, 0.1, 0.1, kit.lowBallGeo);
    puff.castShadow = false;
    kit.smokePuffs.push(puff);
  }

  // Arched front door + frame + wreath
  const buildDoor = (scale: number, z: number, color: number) => {
    const d = new THREE.Shape();
    d.moveTo(-0.25, 0);
    d.lineTo(-0.25, 0.48);
    d.absarc(0, 0.48, 0.25, PI, 0, true);
    d.lineTo(0.25, 0);
    const doorGeo = kit.trackGeo(
      new THREE.ExtrudeGeometry(d, { depth: 0.05, bevelThickness: 0.02, bevelSize: 0.02 })
    );
    kit.add(houseGroup, doorGeo, color, -0.45, 0, z).scale.set(scale, scale, 1);
  };
  buildDoor(1.18, 0.83, 0xf4e6c6);
  buildDoor(1, 0.87, 0x9a5a2c);
  kit.ball(houseGroup, kit.goldMat, -0.3, 0.36, 0.95, 0.032);
  const wreathGeo = kit.trackGeo(new THREE.TorusGeometry(0.12, 0.045, 8, 20));
  kit.add(houseGroup, wreathGeo, 0x38744c, -0.45, 0.55, 0.95, false);
  kit.bow(houseGroup, -0.45, 0.44, 0.99, 0xc6444b, 0.4);

  // Glowing cottage windows
  const addWindow = (x: number, y: number, z: number, w: number, ry: number) => {
    const o = kit.group(houseGroup, x, y, z);
    o.rotation.y = ry;
    kit.box(o, 0x7a4a2a, 0, 0, 0, w + 0.1, w + 0.1, 0.05);
    kit.box(o, kit.glassMat, 0, 0, 0.02, w, w, 0.04);
    kit.box(o, 0x7a4a2a, 0, 0, 0.045, 0.03, w, 0.02);
    kit.box(o, 0x7a4a2a, 0, 0, 0.045, w, 0.03, 0.02);
    kit.ball(o, SNOW_HEX, 0, -w / 2 - 0.07, 0.05, w * 0.66, 0.055, 0.1, kit.lowBallGeo);
  };
  addWindow(0.5, 0.7, 0.86, 0.52, 0);
  addWindow(0, 1.72, 0.86, 0.36, 0);
  addWindow(1.11, 0.7, 0, 0.5, PI / 2);
  addWindow(-1.11, 0.7, 0, 0.5, -PI / 2);
  addWindow(0, 0.7, -0.86, 0.5, PI);

  // Stepping stones, stone base trim, fence, snowman, lamppost, icicles
  for (let i = 0; i < 4; i += 1) {
    kit.cyl(houseGroup, 0xc4ad8c, -0.45 + Math.sin(i * 2) * 0.08, 0.01, 1.15 + i * 0.33, 0.16, 0.18, 0.05, 12);
  }
  for (let k = 0; k < 12; k += 1) {
    const x = -1.1 + k * 0.2;
    for (const z of [-0.87, 0.87] as const) {
      if (z < 0 || Math.abs(x + 0.45) > 0.32) {
        kit.ball(houseGroup, k % 2 ? 0x8d8f99 : 0x757884, x, 0.07, z, 0.13, 0.09, 0.07, kit.lowBallGeo);
      }
    }
  }
  for (let k = 0; k < 9; k += 1) {
    for (const x of [-1.12, 1.12] as const) {
      kit.ball(houseGroup, k % 2 ? 0x8d8f99 : 0x757884, x, 0.07, -0.8 + k * 0.2, 0.07, 0.09, 0.13, kit.lowBallGeo);
    }
  }
  for (const x0 of [0.25, -2.35] as const) {
    for (let i = 0; i < 7; i += 1) {
      const x = x0 + i * 0.24;
      kit.box(houseGroup, 0xb07c4f, x, 0.18, 1.8, 0.06, 0.42, 0.06);
      kit.ball(houseGroup, SNOW_HEX, x, 0.41, 1.8, 0.055, 0.04, 0.055, kit.lowBallGeo);
    }
    for (const y of [0.14, 0.3] as const) {
      kit.box(houseGroup, 0x96653e, x0 + 0.72, y, 1.8, 1.5, 0.04, 0.03);
    }
  }

  // Snowman
  const snowman = kit.group(houseGroup, 1.55, 0, 1.1);
  kit.ball(snowman, SNOW_HEX, 0, 0.22, 0, 0.28);
  kit.ball(snowman, SNOW_HEX, 0, 0.6, 0, 0.2);
  kit.ball(snowman, SNOW_HEX, 0, 0.91, 0, 0.15);
  for (const d of [-1, 1] as const) {
    kit.ball(snowman, 0x222222, d * 0.05, 0.95, 0.14, 0.022);
  }
  const carrotGeo = kit.trackGeo(new THREE.ConeGeometry(0.03, 0.17, 8));
  kit.add(snowman, carrotGeo, 0xf08a2c, 0, 0.9, 0.21, false).rotation.x = PI / 2;
  const scarfGeo = kit.trackGeo(new THREE.TorusGeometry(0.13, 0.04, 8, 20));
  kit.add(snowman, scarfGeo, 0xc6444b, 0, 0.78, 0, false).rotation.x = PI / 2;
  kit.cyl(snowman, 0x26303a, 0, 1.04, 0, 0.17, 0.17, 0.025, 16);
  kit.cyl(snowman, 0x26303a, 0, 1.14, 0, 0.1, 0.1, 0.18, 14);

  // Lamppost
  kit.cyl(houseGroup, 0x2b3340, -1.6, 0.65, 1.25, 0.035, 0.06, 1.3, 10);
  kit.box(houseGroup, kit.glassMat, -1.6, 1.4, 1.25, 0.18, 0.22, 0.18);
  const capGeo = kit.trackGeo(new THREE.ConeGeometry(0.19, 0.14, 4));
  kit.add(houseGroup, capGeo, 0x2b3340, -1.6, 1.58, 1.25, false).rotation.y = PI / 4;
  const lampHalo = new THREE.Sprite(kit.glowMat);
  lampHalo.position.set(-1.6, 1.4, 1.25);
  lampHalo.scale.setScalar(1.2);
  houseGroup.add(lampHalo);

  // Translucent icicles along eaves
  const iceMat = kit.makeMat(0xd5ecff, { roughness: 0.12, transparent: true, opacity: 0.78 });
  const icicleGeo = kit.trackGeo(new THREE.ConeGeometry(0.028, 0.2, 6));
  for (let k = 0; k < 12; k += 1) {
    for (const x of [-1.33, 1.33] as const) {
      const o = kit.add(houseGroup, icicleGeo, iceMat, x, 1.14, -0.92 + k * 0.168, false);
      o.rotation.x = PI;
      o.scale.y = 0.55 + rand() * 0.7;
    }
  }

  // House fairy lights + front gift wire posts
  kit.lights(
    houseGroup,
    [
      [-1.33, 1.25, 1.06],
      [-0.66, 1.74, 1.08],
      [0, 2.24, 1.08],
      [0.66, 1.74, 1.08],
      [1.33, 1.25, 1.06],
    ],
    26
  );
  kit.lights(
    houseGroup,
    [
      [-1.1, 1.4, 0.93],
      [0, 1.22, 0.96],
      [1.1, 1.4, 0.93],
    ],
    12
  );
  kit.lights(
    houseGroup,
    [
      [-2.05, 1.15, 1.48],
      [0, 0.92, 1.5],
      [2.05, 1.15, 1.48],
    ],
    24
  );
  for (const d of [-1, 1] as const) {
    kit.cyl(houseGroup, 0x6f4a30, d * 2.05, 0.57, 1.48, 0.025, 0.035, 1.18, 8);
  }

  const warmHouseLight = new THREE.PointLight(0xffa94d, 3.2, 5.5, 1.5);
  warmHouseLight.position.set(0, 0.9, 1.65);
  houseGroup.add(warmHouseLight);

  addPine(kit, houseGroup, -1.95, -0.2, 0.6, false);
  addPine(kit, houseGroup, 1.95, -0.1, 0.68, false);
  addPine(kit, houseGroup, -1.3, -1.7, 0.55, false);
  addPine(kit, houseGroup, 1.25, -1.8, 0.62, false);

  // Subtle decorative presents in House yard when no user floor gifts are on the page
  addFloorGift(kit, houseStaticFloor, -1.05, -0.18, 2.1, 0.82, 0xc6444b, 0xf2d08a);
  addFloorGift(kit, houseStaticFloor, 0.98, -0.18, 2.1, 0.76, 0x2f6d5c, 0xf6efe2);

  // --- 3. COZY FAIRY WALL ---
  const wallpaperMat = kit.makeMat(0xffffff, { map: kit.textures.wallpaper, roughness: 0.9 });
  kit.add(wallGroup, kit.trackGeo(new THREE.PlaneGeometry(22, 20)), wallpaperMat, 0, 2, -0.34, false);
  kit.box(wallGroup, 0xe3c3b8, 0, 1.85, -0.2, 3.5, 4.3, 0.12);
  const corkMat = kit.makeMat(0xffffff, {
    map: kit.textures.cork,
    bumpMap: kit.textures.cork,
    bumpScale: 0.015,
    roughness: 0.92,
  });
  kit.box(wallGroup, corkMat, 0, 1.85, 0, 2.35, 2.95, 0.14);

  const cream = 0xefe4cc;
  for (const d of [-1, 1] as const) {
    kit.box(wallGroup, cream, 0, 1.85 + d * 1.52, 0.06, 2.55, 0.18, 0.18);
    kit.box(wallGroup, cream, d * 1.2, 1.85, 0.06, 0.18, 3.2, 0.18);
    for (let i = 0; i < 14; i += 1) {
      kit.ball(wallGroup, cream, -1.23 + i * 0.19, 1.85 + d * 1.61, 0.04, 0.11, 0.11, 0.08);
    }
    for (let i = 0; i < 17; i += 1) {
      kit.ball(wallGroup, cream, d * 1.29, 0.33 + i * 0.19, 0.04, 0.11, 0.11, 0.08);
    }
  }

  // Dual braided ribbon garlands + corner bows
  ([0xf0bc9c, 0xaebf98] as const).forEach((color, j) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i += 1) {
      const f = i / 40;
      pts.push(
        new THREE.Vector3(
          -1.25 + f * 2.5,
          3.34 - 0.2 * Math.abs(Math.sin(f * PI * 2)) + Math.sin(f * PI * 12 + j * PI) * 0.04,
          0.22 + Math.cos(f * PI * 12 + j * PI) * 0.04
        )
      );
    }
    kit.add(
      wallGroup,
      kit.trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.042, 7)),
      color
    );
  });
  kit.bow(wallGroup, -1.2, 3.32, 0.28, 0xf0bc9c, 1.1);
  kit.bow(wallGroup, 1.2, 3.32, 0.28, 0xaebf98, 1.1);

  for (const y of [2.72, 1.92, 1.12] as const) {
    kit.lights(
      wallGroup,
      [
        [-1.1, y, 0.13],
        [0, y - 0.22, 0.17],
        [1.1, y, 0.13],
      ],
      11
    );
  }

  // Little shelf with potted plant
  kit.box(wallGroup, 0xc99b6a, -0.95, 0.17, 0.22, 0.95, 0.08, 0.36);
  kit.cyl(wallGroup, 0xf1e8da, -1.15, 0.36, 0.24, 0.16, 0.11, 0.3, 14);
  for (let i = 0; i < 9; i += 1) {
    const q = i * 0.7;
    const leaf = kit.ball(
      wallGroup,
      i % 2 ? 0x5d9458 : 0x76aa6b,
      -1.15 + Math.cos(q) * 0.11,
      0.57 + (i % 3) * 0.08,
      0.24 + Math.sin(q) * 0.1,
      0.12,
      0.035,
      0.065
    );
    leaf.rotation.set(0, -q, 0.6);
  }

  // Corner stars flanking board
  (
    [
      [-1.55, 3.6],
      [1.55, 3.45],
      [1.58, 0.3],
      [-1.57, 1.8],
    ] as const
  ).forEach(([sx, sy]) => {
    kit.add(wallGroup, kit.starGeo, 0xf3d9a4, sx, sy, -0.08, false).scale.setScalar(0.5);
  });

  // Wooden shelf table with gifts, cocoa mug, glowing candles
  const woodMat = kit.makeMat(0xffffff, { map: kit.textures.wood, roughness: 0.78 });
  kit.box(wallGroup, woodMat, 0, -0.59, 0.5, 14, 0.25, 1.9);
  addFloorGift(kit, wallStaticFloor, -1.25, -0.46, 0.76, 1.02, 0xc6444b, 0xf2d08a);
  addFloorGift(kit, wallStaticFloor, -0.58, -0.46, 0.92, 0.72, 0xe89ab5, 0xfff3d6);
  kit.cyl(wallStaticFloor, 0xf4ece0, 0.75, -0.24, 0.8, 0.18, 0.16, 0.44, 16);
  const mugHandle = kit.trackGeo(new THREE.TorusGeometry(0.11, 0.035, 8, 18));
  kit.add(wallStaticFloor, mugHandle, 0xf4ece0, 0.95, -0.24, 0.8, false);
  kit.cyl(wallStaticFloor, 0x6b3f28, 0.75, -0.015, 0.8, 0.15, 0.15, 0.012, 14);
  for (const d of [-1, 1] as const) {
    kit.ball(wallStaticFloor, 0xffffff, 0.75 + d * 0.05, 0, 0.8, 0.05, 0.035, 0.05);
  }
  for (const x of [1.62, 1.88] as const) {
    kit.cyl(wallGroup, 0xf6e7c8, x, -0.22, 0.52, 0.085, 0.085, 0.48, 14);
    const flame = kit.ball(wallGroup, kit.bulbMat, x, 0.09, 0.52, 0.03, 0.07, 0.03, kit.lowBallGeo);
    flame.castShadow = false;
    const s = new THREE.Sprite(kit.glowMat);
    s.position.set(x, 0.1, 0.53);
    s.scale.setScalar(0.28);
    s.userData.phase = x * 9;
    wallGroup.add(s);
    kit.glowSprites.push(s);
  }
  kit.lights(
    wallGroup,
    [
      [-3, 4.95, -0.18],
      [-1.5, 4.45, -0.1],
      [0, 4.82, -0.1],
      [1.5, 4.45, -0.1],
      [3, 4.95, -0.18],
    ],
    30
  );

  // --- 4. OUTDOOR WINTER BACKDROP ---
  const outdoor = kit.group(scene);
  const groundMat = kit.makeMat(0x8fa9cc, { roughness: 0.88 });
  const groundGeo = kit.trackGeo(new THREE.CircleGeometry(36, 48));
  const ground = kit.add(outdoor, groundGeo, groundMat, 0, -0.4, 0, false);
  ground.rotation.x = -PI / 2;

  const makeInstancedRing = (
    geo: THREE.BufferGeometry,
    material: THREE.Material,
    count: number,
    place: (obj: THREE.Object3D) => void
  ) => {
    const inst = new THREE.InstancedMesh(geo, material, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      place(dummy);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.receiveShadow = true;
    outdoor.add(inst);
  };

  makeInstancedRing(
    kit.trackGeo(new THREE.ConeGeometry(0.75, 2.4, 8)),
    kit.mat(0x1f4944),
    180,
    (o) => {
      const s = 0.72 + rand() * 0.95;
      const q = rand() * TAU;
      const r = 21 + rand() * 6;
      o.position.set(Math.cos(q) * r, 1.2 * s - 0.4, Math.sin(q) * r);
      o.scale.setScalar(s);
    }
  );
  makeInstancedRing(kit.lowBallGeo, kit.snowMat, 64, (o) => {
    const s = 0.16 + rand() * 0.45;
    const q = rand() * TAU;
    const r = 3.5 + rand() * 10;
    o.position.set(Math.cos(q) * r, -0.4, Math.sin(q) * r);
    o.scale.set(s, s * 0.34, s);
  });

  // Low-poly snow-capped mountains
  const rockMat = kit.makeMat(0x2e4e73, { flatShading: true, roughness: 0.92 });
  const capMat = kit.makeMat(0xe6effc, { flatShading: true, roughness: 0.85 });
  for (let i = 0; i < 18; i += 1) {
    const q = (i / 18) * TAU + rand() * 0.16;
    const h = 3.2 + rand() * 3.4;
    const w = 4.2 + rand() * 2.5;
    const x = Math.cos(q) * 29;
    const z = Math.sin(q) * 29;
    kit.add(outdoor, kit.trackGeo(new THREE.ConeGeometry(w, h, 7)), rockMat, x, h / 2 - 0.5, z, false);
    kit.add(
      outdoor,
      kit.trackGeo(new THREE.ConeGeometry(w * 0.375, h * 0.365, 7)),
      capMat,
      x,
      h * 0.822 - 0.5,
      z,
      false
    );
  }

  // Soft northern-lights aurora curtain
  const auroraMat = kit.trackMat(
    new THREE.MeshBasicMaterial({
      map: kit.textures.aurora,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  const auroraMesh = new THREE.Mesh(
    kit.trackGeo(new THREE.CylinderGeometry(34, 34, 16, 48, 1, true)),
    auroraMat
  );
  auroraMesh.position.y = 7.2;
  outdoor.add(auroraMesh);
  kit.auroraMesh = auroraMesh;

  // Starfield
  const starCount = 460;
  const farStars = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const q = rand() * TAU;
    farStars[i * 3] = Math.cos(q) * 32;
    farStars[i * 3 + 1] = 2 + rand() * 14;
    farStars[i * 3 + 2] = Math.sin(q) * 32;
  }
  const starFieldGeo = kit.trackGeo(new THREE.BufferGeometry());
  starFieldGeo.setAttribute('position', new THREE.BufferAttribute(farStars, 3));
  const starPointsMat = kit.trackMat(
    new THREE.PointsMaterial({
      size: 0.52,
      map: kit.textures.glow,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  outdoor.add(new THREE.Points(starFieldGeo, starPointsMat));

  // Luminous full moon tucked cleanly in the upper-right sky (fog-free smooth sphere in front of halo)
  const moonMat = kit.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff6e0,
      fog: false,
      toneMapped: false,
    })
  );
  const moonGeo = kit.trackGeo(new THREE.SphereGeometry(0.88, 32, 24));
  const moonMesh = kit.add(outdoor, moonGeo, moonMat, 4.1, 5.4, -26, false);
  moonMesh.castShadow = false;
  moonMesh.receiveShadow = false;
  const moonHaloMat = kit.trackMat(
    new THREE.SpriteMaterial({
      map: kit.textures.glow,
      color: 0xfff1cc,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.72,
      fog: false,
      toneMapped: false,
    })
  );
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.position.set(4.1, 5.4, -27.2);
  moonHalo.scale.setScalar(6.2);
  outdoor.add(moonHalo);

  // Falling snow particles
  const snowCount = 220;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i += 1) {
    snowPositions[i * 3] = rand() * 10 - 5;
    snowPositions[i * 3 + 1] = rand() * 6.2;
    snowPositions[i * 3 + 2] = rand() * 8 - 4;
  }
  const snowGeo = kit.trackGeo(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowPointsMat = kit.trackMat(
    new THREE.PointsMaterial({
      size: 0.06,
      map: kit.textures.snowFlake,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  const snowPoints = new THREE.Points(snowGeo, snowPointsMat);
  scene.add(snowPoints);

  kit.applyClayGrain();

  return {
    scenes: {
      memory_wall: wallGroup,
      wish_tree: treeGroup,
      constellation: houseGroup,
    },
    staticFloorProps: {
      memory_wall: wallStaticFloor,
      wish_tree: treeStaticFloor,
      constellation: houseStaticFloor,
    },
    outdoor,
    snowPoints,
    snowPositions,
    snowGeo,
    topperHeights: {
      wish_tree: 3.68,
      constellation: 2.74,
      memory_wall: 3.6,
    },
    moodMaterials: {
      treeCoreMat,
      treeLeafAMat,
      treeLeafBMat,
      treeSnowCapMat,
      treeBaubleMats: shinyBaubles,
      groundMat,
      mountainRockMat: rockMat,
      mountainCapMat: capMat,
      moonMat,
    },
  };
}
