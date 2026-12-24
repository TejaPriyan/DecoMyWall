import * as THREE from 'three';
import type { OrnamentVariant, TopperKey } from '@/types/yearwoven';
import { SNOW_HEX, type SceneKit } from './context';

function addCuteEyes(
  kit: SceneKit,
  parent: THREE.Object3D,
  y: number,
  z: number,
  spread = 0.038
): void {
  for (const d of [-1, 1] as const) {
    kit.ball(parent, 0x35202b, d * spread, y, z, 0.014);
    kit.ball(parent, 0xf68ba2, d * (spread + 0.03), y - 0.026, z - 0.008, 0.021, 0.012, 0.01);
  }
}

function addBearBase(kit: SceneKit, parent: THREE.Object3D, furColor: number): void {
  kit.ball(parent, furColor, 0, -0.07, 0, 0.09, 0.1, 0.082);
  kit.ball(parent, furColor, 0, 0.07, 0, 0.115, 0.1, 0.095);
  for (const d of [-1, 1] as const) {
    kit.ball(parent, furColor, d * 0.085, 0.155, 0, 0.04);
    kit.ball(parent, furColor, d * 0.09, -0.06, 0.03, 0.035, 0.055, 0.035);
    kit.ball(parent, furColor, d * 0.06, -0.15, 0.03, 0.044, 0.035, 0.05);
  }
  kit.ball(parent, 0xffe8cf, 0, 0.042, 0.086, 0.045, 0.033, 0.025);
  addCuteEyes(kit, parent, 0.085, 0.093);
}

function addHeart(
  kit: SceneKit,
  parent: THREE.Object3D,
  colorOrMat: number | THREE.Material,
  x: number,
  y: number,
  z: number,
  scale: number
): THREE.Mesh {
  const m = kit.add(parent, kit.heartGeo, colorOrMat, x, y, z, false);
  m.scale.setScalar(scale);
  return m;
}

const ORNAMENT_BUILDERS: Record<
  OrnamentVariant,
  (kit: SceneKit, g: THREE.Group) => void
> = {
  'crystal-bunny': (kit, g) => {
    kit.ball(g, 0xc3cdf5, 0, -0.07, 0, 0.1, 0.11, 0.09);
    kit.ball(g, 0xdde4ff, 0, 0.07, 0, 0.11, 0.1, 0.095);
    for (const d of [-1, 1] as const) {
      kit.ball(g, 0xdde4ff, d * 0.05, 0.2, 0, 0.033, 0.092, 0.028);
      kit.ball(g, 0xf7b5c8, d * 0.05, 0.2, 0.024, 0.015, 0.06, 0.01);
    }
    addCuteEyes(kit, g, 0.08, 0.092);
    kit.bow(g, 0, -0.02, 0.1, kit.goldMat, 0.32);
  },

  'sparkle-bear': (kit, g) => {
    addBearBase(kit, g, 0xf39bb6);
    kit.add(g, kit.starGeo, kit.goldMat, 0, -0.08, 0.1, false).scale.setScalar(0.32);
    const hatGeo = kit.trackGeo(new THREE.ConeGeometry(0.056, 0.085, 6));
    kit.add(g, hatGeo, kit.goldMat, 0, 0.2, 0, false);
  },

  'golden-heart': (kit, g) => {
    addHeart(kit, g, kit.goldMat, 0, 0, 0, 1.25);
    addHeart(kit, g, 0xe8527a, 0, 0, 0.048, 0.62);
  },

  'shooting-star': (kit, g) => {
    const s = kit.add(g, kit.starGeo, kit.goldMat, 0.045, 0.03, 0, false);
    s.scale.setScalar(0.6);
    const face = kit.group(g, 0.045, 0, 0);
    addCuteEyes(kit, face, 0.038, 0.052, 0.034);
    const trailColors: Array<[number, number, number]> = [
      [0xfff3c4, -0.09, -0.048],
      [0x9fe0c8, -0.07, -0.1],
      [0xf5a6be, -0.05, -0.145],
    ];
    for (const [color, x, y] of trailColors) {
      kit.ball(g, color, x, y, -0.02, 0.125, 0.021, 0.02).rotation.z = 0.48;
    }
  },

  'fairy-jar': (kit, g) => {
    const jarMat = kit.makeMat(0xbfe6ff, {
      transparent: true,
      opacity: 0.48,
      roughness: 0.12,
      metalness: 0.1,
    });
    kit.cyl(g, jarMat, 0, -0.03, 0, 0.11, 0.11, 0.22, 16);
    kit.cyl(g, 0xb88755, 0, 0.11, 0, 0.072, 0.072, 0.06, 12);
    kit.add(g, kit.starGeo, kit.goldMat, 0, -0.04, 0, false).scale.setScalar(0.36);
    for (const [fx, fy, fz] of [
      [-0.04, 0.02, 0.03],
      [0.045, -0.08, 0.02],
      [0.02, 0.04, -0.03],
    ] as const) {
      kit.ball(g, kit.bulbMat, fx, fy, fz, 0.015);
    }
    kit.bow(g, 0, 0.08, 0.11, 0xf29bb5, 0.28);
  },

  'velvet-choco-box': (kit, g) => {
    addHeart(kit, g, 0xa82838, 0, -0.01, -0.02, 1.15);
    addHeart(kit, g, 0xc73848, 0, 0, 0.032, 1.05);
    kit.box(g, kit.goldMat, 0, 0, 0.065, 0.036, 0.24, 0.016);
    kit.box(g, kit.goldMat, 0, 0.015, 0.065, 0.25, 0.032, 0.016);
    kit.bow(g, 0, 0.11, 0.075, kit.goldMat, 0.34);
  },

  'strawberry-choco': (kit, g) => {
    kit.box(g, 0x6b3a24, 0, 0.04, 0, 0.19, 0.26, 0.045);
    for (let i = 0; i < 6; i += 1) {
      kit.box(
        g,
        0x85492e,
        ((i % 2) - 0.5) * 0.085,
        0.14 - (i >> 1) * 0.072,
        0.028,
        0.07,
        0.06,
        0.02
      );
    }
    kit.box(g, 0xf07f9e, 0, -0.08, 0.01, 0.21, 0.14, 0.08);
    addHeart(kit, g, 0xffffff, 0, -0.08, 0.06, 0.42);
  },

  'truffle-box': (kit, g) => {
    addHeart(kit, g, 0xe88ca8, 0, 0, -0.015, 1.16);
    addHeart(kit, g, 0xf8c4d4, 0, 0, 0.025, 1.02);
    for (const [cx, cy, color] of [
      [-0.055, 0.02, 0x5c301e],
      [0.055, 0.02, 0xb87442],
      [0, -0.045, 0x7a4228],
    ] as const) {
      kit.ball(g, color, cx, cy, 0.06, 0.036, 0.034, 0.026);
    }
    kit.bow(g, 0, 0.11, 0.065, 0xd8466a, 0.3);
  },

  'matcha-choco': (kit, g) => {
    kit.box(g, 0x5e9e72, 0, 0.04, 0, 0.19, 0.25, 0.046);
    for (let i = 0; i < 6; i += 1) {
      kit.box(
        g,
        0x78b588,
        ((i % 2) - 0.5) * 0.084,
        0.135 - (i >> 1) * 0.07,
        0.028,
        0.068,
        0.056,
        0.02
      );
    }
    kit.box(g, 0xfff3dc, 0, -0.075, 0.012, 0.21, 0.135, 0.08);
    kit.box(g, 0x3b7652, 0, -0.075, 0.058, 0.12, 0.024, 0.012);
    kit.ball(g, 0x78b588, 0, -0.075, 0.064, 0.03, 0.026, 0.012);
  },

  'chocolate-bonbon': (kit, g) => {
    const foil = kit.makeMat(0xd4864b, { roughness: 0.28, metalness: 0.45 });
    kit.ball(g, foil, 0, 0, 0, 0.105, 0.09, 0.09);
    const twistGeo = kit.trackGeo(new THREE.ConeGeometry(0.055, 0.09, 8));
    for (const d of [-1, 1] as const) {
      const tw = kit.add(g, twistGeo, foil, d * 0.135, 0, 0, false);
      tw.rotation.z = d * (Math.PI / 2);
    }
    kit.box(g, kit.goldMat, 0, 0, 0, 0.035, 0.185, 0.185);
  },

  'strawberry-cupcake': (kit, g) => {
    kit.cyl(g, 0xf2c08a, 0, -0.09, 0, 0.11, 0.08, 0.12, 14);
    for (const [y, rx, ry] of [
      [0, 0.12, 0.065],
      [0.055, 0.095, 0.055],
      [0.105, 0.062, 0.048],
    ] as const) {
      kit.ball(g, 0xff9fc2, 0, y, 0, rx, ry, rx);
    }
    kit.ball(g, 0xd9283c, 0, 0.165, 0, 0.04);
    const sprinkleColors = [0xffffff, 0xffd34d, 0x7fd6c2];
    for (let i = 0; i < 8; i += 1) {
      kit.ball(
        g,
        sprinkleColors[i % 3],
        Math.sin(i * 2.4) * 0.08,
        0.01 + (i % 3) * 0.03,
        0.105 - (i % 3) * 0.01,
        0.013
      );
    }
  },

  'hot-cocoa': (kit, g) => {
    kit.cyl(g, 0xfff3e4, 0, -0.03, 0, 0.11, 0.095, 0.2, 16);
    const handleGeo = kit.trackGeo(new THREE.TorusGeometry(0.055, 0.018, 8, 16));
    kit.add(g, handleGeo, 0xfff3e4, 0.12, -0.02, 0, false);
    kit.cyl(g, 0x6b3a24, 0, 0.072, 0, 0.095, 0.095, 0.012, 14);
    for (const d of [-1, 0, 1] as const) {
      kit.ball(g, 0xffffff, d * 0.045, 0.09, 0.02, 0.03, 0.024, 0.03);
    }
    addCuteEyes(kit, g, -0.02, 0.108);
  },

  'caramel-macaron': (kit, g) => {
    kit.ball(g, 0xb896e4, 0, 0.058, 0, 0.125, 0.058, 0.115);
    kit.cyl(g, 0xfff4df, 0, 0, 0, 0.118, 0.118, 0.045, 16);
    kit.ball(g, 0xf2b59c, 0, -0.058, 0, 0.125, 0.058, 0.115);
    addCuteEyes(kit, g, 0.005, 0.118, 0.034);
  },

  'candy-lollipop': (kit, g) => {
    kit.cyl(g, 0xfff5ea, 0, -0.1, 0, 0.018, 0.018, 0.2, 8);
    kit.cyl(g, 0xf5849e, 0, 0.05, 0, 0.115, 0.115, 0.042, 18).rotation.x = Math.PI / 2;
    const swirl = kit.trackGeo(new THREE.TorusGeometry(0.068, 0.018, 8, 20));
    kit.add(g, swirl, 0xfff6f8, 0, 0.05, 0.022, false);
    kit.ball(g, 0xfff6f8, 0, 0.05, 0.024, 0.032, 0.032, 0.018);
    kit.bow(g, 0, -0.055, 0.035, 0xffe08a, 0.26);
  },

  'ribbon-gift-box': (kit, g) => {
    kit.box(g, 0xe86b7a, 0, -0.02, 0, 0.28, 0.22, 0.24);
    kit.box(g, 0xf58a99, 0, 0.105, 0, 0.31, 0.06, 0.27);
    kit.box(g, kit.goldMat, 0, 0.005, 0, 0.055, 0.29, 0.28);
    kit.box(g, kit.goldMat, 0, 0.005, 0, 0.32, 0.29, 0.055);
    kit.bow(g, 0, 0.18, 0, kit.goldMat, 0.48);
    addHeart(kit, g, 0xfff0f3, 0, -0.02, 0.145, 0.3);
  },

  'crimson-gift-box': (kit, g) => {
    // Classic festive ruby-red cube with lush gold cross-ribbon, big bow & cream gift tag
    kit.box(g, 0xc92c3b, 0, -0.02, 0, 0.3, 0.25, 0.28);
    kit.box(g, 0xe1404e, 0, 0.12, 0, 0.34, 0.068, 0.32);
    kit.box(g, kit.goldMat, 0, 0.005, 0, 0.06, 0.325, 0.33);
    kit.box(g, kit.goldMat, 0, 0.005, 0, 0.35, 0.325, 0.06);
    kit.bow(g, 0, 0.2, 0, kit.goldMat, 0.56);
    // Dangling cream gift tag tucked on front right
    const tag = kit.box(g, 0xfff5e4, 0.085, 0.02, 0.165, 0.075, 0.095, 0.014);
    tag.rotation.z = -0.22;
    kit.ball(g, 0xd8424d, 0.08, 0.052, 0.175, 0.011);
  },

  'emerald-gift-box': (kit, g) => {
    // Tall pine-emerald rectangular box with ivory-cream satin ribbon & winter holly sprig
    kit.box(g, 0x246b51, 0, -0.01, 0, 0.24, 0.31, 0.24);
    kit.box(g, 0x358868, 0, 0.155, 0, 0.28, 0.065, 0.28);
    const creamRibbon = 0xf7ecd4;
    kit.box(g, creamRibbon, 0, 0.02, 0, 0.052, 0.385, 0.29);
    kit.box(g, creamRibbon, 0, 0.02, 0, 0.29, 0.385, 0.052);
    kit.bow(g, 0, 0.23, 0, creamRibbon, 0.5);
    // Evergreen holly leaves + twin berries at knot
    for (const d of [-1, 1] as const) {
      const leaf = kit.ball(g, 0x2f875e, d * 0.055, 0.185, 0.145, 0.048, 0.024, 0.018);
      leaf.rotation.z = -d * 0.45;
    }
    kit.ball(g, 0xe24250, -0.016, 0.18, 0.165, 0.02);
    kit.ball(g, 0xe24250, 0.016, 0.18, 0.165, 0.02);
    kit.ball(g, 0xf25b69, 0, 0.205, 0.165, 0.018);
  },

  'blush-gift-box': (kit, g) => {
    // Wide pastel rose box with pearl polka dots & puffy champagne-gold bow
    kit.box(g, 0xf097b2, 0, -0.04, 0, 0.34, 0.21, 0.26);
    kit.box(g, 0xffb8ce, 0, 0.08, 0, 0.38, 0.062, 0.3);
    const pearl = 0xfff8fa;
    for (const [dx, dy] of [
      [-0.11, -0.02],
      [0.11, -0.02],
      [-0.09, -0.1],
      [0.09, -0.1],
    ] as const) {
      kit.ball(g, pearl, dx, dy, 0.135, 0.022, 0.022, 0.012);
      kit.ball(g, pearl, dx, dy, -0.135, 0.022, 0.022, 0.012);
    }
    kit.box(g, kit.goldMat, 0, -0.015, 0, 0.054, 0.28, 0.31);
    kit.box(g, kit.goldMat, 0, -0.015, 0, 0.39, 0.28, 0.054);
    kit.bow(g, 0, 0.155, 0, kit.goldMat, 0.54);
  },

  'starlight-gift-box': (kit, g) => {
    // Midnight sapphire starry gift box crowned with a shimmering golden star atop the bow
    kit.box(g, 0x294685, 0, -0.02, 0, 0.29, 0.25, 0.27);
    kit.box(g, 0x3f62ad, 0, 0.12, 0, 0.33, 0.064, 0.31);
    kit.box(g, kit.goldMat, 0, 0.005, 0, 0.054, 0.32, 0.32);
    kit.box(g, kit.goldMat, 0, 0.005, 0, 0.34, 0.32, 0.054);
    kit.bow(g, 0, 0.19, 0, kit.goldMat, 0.48);
    // Golden star topper + tiny star studs on box front
    kit.add(g, kit.starGeo, kit.goldMat, 0, 0.23, 0.02, false).scale.setScalar(0.32);
    for (const [sx, sy] of [
      [-0.095, 0.025],
      [0.095, -0.075],
    ] as const) {
      kit.add(g, kit.starGeo, kit.goldMat, sx, sy, 0.14, false).scale.setScalar(0.14);
    }
  },

  'honey-gift-box': (kit, g) => {
    // Warm honey-gold striped keepsake box tied with berry-crimson satin ribbon & bow
    kit.box(g, 0xebb549, 0, -0.02, 0, 0.29, 0.25, 0.27);
    for (const sx of [-0.1, 0.1] as const) {
      kit.box(g, 0xfff4cc, sx, -0.02, 0, 0.036, 0.252, 0.276);
    }
    kit.box(g, 0xf7ca66, 0, 0.12, 0, 0.33, 0.064, 0.31);
    const berryRibbon = 0xc93242;
    kit.box(g, berryRibbon, 0, 0.005, 0, 0.058, 0.322, 0.32);
    kit.box(g, berryRibbon, 0, 0.005, 0, 0.34, 0.322, 0.058);
    kit.bow(g, 0, 0.2, 0, berryRibbon, 0.55);
  },

  'lavender-gift-box': (kit, g) => {
    // Charming round cylindrical lavender hatbox gift with domed lid, silk ribbon & heart charm
    kit.cyl(g, 0x9b88de, 0, -0.025, 0, 0.155, 0.15, 0.24, 22);
    kit.cyl(g, 0xc0b2f5, 0, 0.115, 0, 0.175, 0.175, 0.075, 22);
    const silkGold = 0xf4dca0;
    kit.box(g, silkGold, 0, 0.005, 0, 0.052, 0.32, 0.355);
    kit.box(g, silkGold, 0, 0.005, 0, 0.355, 0.32, 0.052);
    kit.cyl(g, silkGold, 0, -0.03, 0, 0.158, 0.158, 0.045, 22);
    kit.bow(g, 0, 0.195, 0, silkGold, 0.5);
    addHeart(kit, g, 0xf284ac, 0, -0.03, 0.17, 0.3);
  },

  'plush-teddy': (kit, g) => {
    addBearBase(kit, g, 0xc98b57);
    kit.bow(g, 0, -0.02, 0.095, 0x4fa888, 0.34);
  },

  snowglobe: (kit, g) => {
    kit.cyl(g, 0x7c4f32, 0, -0.1, 0, 0.09, 0.11, 0.08, 14);
    kit.cyl(g, kit.goldMat, 0, -0.058, 0, 0.094, 0.094, 0.018, 14);
    const domeMat = kit.makeMat(0xd4efff, {
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.12,
    });
    kit.ball(g, domeMat, 0, 0.04, 0, 0.115, 0.115, 0.115);
    const miniPine = kit.trackGeo(new THREE.ConeGeometry(0.05, 0.11, 7));
    kit.add(g, miniPine, 0x3b8464, 0, 0.015, 0, false);
    kit.add(g, kit.starGeo, kit.goldMat, 0, 0.082, 0, false).scale.setScalar(0.16);
    kit.ball(g, SNOW_HEX, 0, -0.038, 0, 0.085, 0.025, 0.085);
  },

  'knitted-mitten': (kit, g) => {
    kit.ball(g, 0xde6e5e, 0, -0.02, 0, 0.095, 0.12, 0.058);
    kit.ball(g, 0xde6e5e, -0.09, -0.01, 0, 0.048, 0.068, 0.045).rotation.z = 0.52;
    kit.cyl(g, 0xfff0e2, 0, 0.09, 0, 0.082, 0.082, 0.056, 14);
    addHeart(kit, g, 0xfff3f0, 0.01, -0.03, 0.062, 0.34);
  },

  'love-letter': (kit, g) => {
    kit.box(g, 0xfff1e0, 0, 0, 0, 0.3, 0.2, 0.042);
    for (const d of [-1, 1] as const) {
      kit.box(g, 0xd9b99a, d * 0.07, 0.04, 0.024, 0.18, 0.013, 0.008).rotation.z = d * 0.55;
    }
    addHeart(kit, g, 0xe0446a, 0, -0.01, 0.045, 0.46);
  },

  'mini-polaroid': (kit, g) => {
    kit.box(g, 0xfffaf2, 0, 0, 0, 0.24, 0.3, 0.032);
    kit.box(g, 0xb49ad8, 0, 0.035, 0.018, 0.195, 0.19, 0.008);
    kit.ball(g, 0xffd27a, 0.045, 0.08, 0.024, 0.028, 0.028, 0.008);
    kit.ball(g, 0x4f6f9e, -0.03, -0.035, 0.024, 0.07, 0.035, 0.008);
    addHeart(kit, g, 0xe8527a, 0, -0.105, 0.024, 0.2);
  },

  lantern: (kit, g) => {
    const body = kit.makeMat(0xf0926e, {
      emissive: 0xd96638,
      emissiveIntensity: 0.45,
      roughness: 0.65,
    });
    kit.ball(g, body, 0, 0, 0, 0.115, 0.13, 0.115);
    kit.cyl(g, kit.goldMat, 0, 0.12, 0, 0.068, 0.068, 0.03, 12);
    kit.cyl(g, kit.goldMat, 0, -0.12, 0, 0.068, 0.068, 0.03, 12);
    kit.cyl(g, 0xe46268, 0, -0.175, 0, 0.016, 0.026, 0.08, 8);
  },

  crescent: (kit, g) => {
    const arcGeo = kit.trackGeo(new THREE.TorusGeometry(0.11, 0.045, 10, 20, Math.PI * 1.4));
    const moon = kit.add(g, arcGeo, kit.goldMat, 0.02, 0, 0, false);
    moon.rotation.z = Math.PI * 0.65;
    kit.add(g, kit.starGeo, kit.goldMat, -0.06, -0.02, 0.02, false).scale.setScalar(0.24);
  },

  'folded-note': (kit, g) => {
    kit.box(g, 0xfff5e6, 0, 0, 0, 0.24, 0.19, 0.044);
    kit.box(g, 0x9b8bc2, 0, 0, 0.026, 0.246, 0.018, 0.012);
    kit.box(g, kit.goldMat, 0, 0, 0.026, 0.02, 0.196, 0.012);
    kit.ball(g, 0xe05872, 0, 0, 0.036, 0.032, 0.032, 0.014);
  },

  'star-charm': (kit, g) => {
    const s = kit.add(g, kit.starGeo, kit.goldMat, 0, 0, 0, false);
    s.scale.setScalar(0.66);
    addCuteEyes(kit, g, 0.008, 0.055, 0.036);
  },

  'botanical-leaf': (kit, g) => {
    for (const [lx, ly, rz] of [
      [-0.06, 0.04, 0.45],
      [0.06, 0.04, -0.45],
      [0, 0.1, 0],
    ] as const) {
      kit.ball(g, 0x4ea078, lx, ly, 0, 0.062, 0.088, 0.032).rotation.z = rz;
    }
    kit.cyl(g, 0x357456, 0, -0.06, 0, 0.012, 0.012, 0.14, 6);
    kit.ball(g, 0xe0566e, 0, 0.01, 0.035, 0.024);
    kit.bow(g, 0, -0.04, 0.025, kit.goldMat, 0.22);
  },

  'woven-medallion': (kit, g) => {
    const rim = kit.trackGeo(new THREE.TorusGeometry(0.115, 0.026, 8, 22));
    kit.add(g, rim, kit.goldMat, 0, 0, 0, false);
    kit.cyl(g, 0xfdf4e4, 0, 0, 0, 0.1, 0.1, 0.03, 18).rotation.x = Math.PI / 2;
    kit.add(g, kit.starGeo, kit.goldMat, 0, 0, 0.022, false).scale.setScalar(0.28);
  },
};

export function buildOrnamentCharm(
  kit: SceneKit,
  variant: OrnamentVariant,
  target: THREE.Group
): void {
  const builder = ORNAMENT_BUILDERS[variant] ?? ORNAMENT_BUILDERS['ribbon-gift-box'];
  builder(kit, target);
}

/**
 * Builds a plump, grounded 3D wrapped present resting flush on y = 0 so it sits naturally
 * under the Wish Tree, on the Cozy Wall wooden shelf, or in the Gift House snowdrift.
 */
export function buildFloorGiftBox(
  kit: SceneKit,
  variant: OrnamentVariant,
  target: THREE.Group
): void {
  const inner = new THREE.Group();
  const builder = ORNAMENT_BUILDERS[variant] ?? ORNAMENT_BUILDERS['crimson-gift-box'];
  builder(kit, inner);
  const scale = variant === 'emerald-gift-box' ? 1.32 : 1.38;
  inner.scale.setScalar(scale);
  // Lift inner origin so box bottom (approx -0.145 * scale) rests solidly at y = 0
  inner.position.y = variant === 'emerald-gift-box' ? 0.22 : 0.2;
  target.add(inner);
}

export function buildTopper(
  kit: SceneKit,
  topperKey: TopperKey,
  parent: THREE.Object3D,
  y: number,
  scale = 1
): THREE.Group {
  const holder = kit.group(parent, 0, y, 0, scale);

  switch (topperKey) {
    case 'ribbon-bow': {
      kit.bow(holder, 0, 0.04, 0, 0xd8465a, 1.08);
      kit.ball(holder, kit.goldMat, 0, 0.04, 0.05, 0.056);
      break;
    }
    case 'crescent': {
      const arcGeo = kit.trackGeo(new THREE.TorusGeometry(0.22, 0.075, 10, 24, Math.PI * 1.4));
      const moon = kit.add(holder, arcGeo, kit.goldMat, 0.02, 0.02, 0, false);
      moon.rotation.z = Math.PI * 0.65;
      kit.add(holder, kit.starGeo, 0xfff1c4, -0.06, -0.02, 0.05, false).scale.setScalar(0.35);
      break;
    }
    case 'crown': {
      kit.cyl(holder, kit.goldMat, 0, -0.04, 0, 0.22, 0.19, 0.18, 12);
      const spikeGeo = kit.trackGeo(new THREE.ConeGeometry(0.065, 0.16, 6));
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const px = Math.cos(a) * 0.17;
        const pz = Math.sin(a) * 0.17;
        kit.add(holder, spikeGeo, kit.goldMat, px, 0.11, pz, false);
        kit.ball(holder, 0xfff5e0, px, 0.2, pz, 0.036);
      }
      kit.ball(holder, 0xd8465a, 0, -0.04, 0.2, 0.045);
      break;
    }
    case 'sparkle-heart': {
      addHeart(kit, holder, 0xe85070, 0, 0.02, 0, 1.55);
      addHeart(kit, holder, kit.goldMat, 0, 0.02, 0.048, 0.72);
      break;
    }
    case 'snow-globe': {
      kit.cyl(holder, 0x805030, 0, -0.17, 0, 0.16, 0.19, 0.12, 16);
      kit.cyl(holder, kit.goldMat, 0, -0.105, 0, 0.165, 0.165, 0.026, 16);
      const dome = kit.makeMat(0xd6f0ff, {
        transparent: true,
        opacity: 0.44,
        roughness: 0.08,
        metalness: 0.14,
      });
      kit.ball(holder, dome, 0, 0.06, 0, 0.22);
      const pineGeo = kit.trackGeo(new THREE.ConeGeometry(0.09, 0.2, 8));
      kit.add(holder, pineGeo, 0x2f7d5b, 0, 0.02, 0, false);
      kit.add(holder, kit.starGeo, kit.goldMat, 0, 0.14, 0, false).scale.setScalar(0.26);
      break;
    }
    case 'star':
    default: {
      kit.add(holder, kit.starGeo, kit.goldMat, 0, 0, 0, false).scale.setScalar(1.08);
      break;
    }
  }

  kit.starMeshes.push(holder);
  return holder;
}

export const SUPPORTED_ORNAMENT_VARIANTS: readonly OrnamentVariant[] = Object.keys(
  ORNAMENT_BUILDERS
) as OrnamentVariant[];
