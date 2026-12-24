import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ORNAMENT_VARIANTS, TOPPER_KEYS } from '@/config/brand';
import { SUPPORTED_ORNAMENT_VARIANTS } from '@/components/wall/three/ornaments';
import {
  SCENE_CAMERA_FITS,
  THREE_HANG_SLOTS,
} from '@/components/wall/three/scenes';
import { VIEW_DIMENSION_STORAGE_KEY } from '@/components/wall/ViewDimensionToggle';

const ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('3D diorama stage and 2D/3D view toggle', () => {
  it('supports every DecoMyWall ornament variant and topper in 3D', () => {
    const supportedSet = new Set<string>(SUPPORTED_ORNAMENT_VARIANTS);
    expect(SUPPORTED_ORNAMENT_VARIANTS).toHaveLength(ORNAMENT_VARIANTS.length);
    for (const variant of ORNAMENT_VARIANTS) {
      expect(supportedSet.has(variant), `Missing 3D builder for ${variant}`).toBe(true);
    }

    const ornamentsSource = readSource('src/components/wall/three/ornaments.ts');
    for (const topper of TOPPER_KEYS) {
      expect(
        ornamentsSource.includes(`'${topper}'`) || ornamentsSource.includes(`"${topper}"`),
        `Missing 3D topper case for ${topper}`
      ).toBe(true);
    }
  });

  it('defines 12 hanging slots and camera fits for Wall, Tree, and House', () => {
    for (const layout of ['memory_wall', 'wish_tree', 'constellation'] as const) {
      expect(THREE_HANG_SLOTS[layout]).toHaveLength(12);
      const fit = SCENE_CAMERA_FITS[layout];
      expect(fit.width).toBeGreaterThan(0);
      expect(fit.height).toBeGreaterThan(0);
      expect(Number.isFinite(fit.targetY)).toBe(true);
    }
  });

  it('defaults to 3d and wires ViewDimensionToggle + lazy ThreeWallStage into wall and landing views', () => {
    expect(VIEW_DIMENSION_STORAGE_KEY).toBe('yearwoven:view-dimension');

    const toggleSource = readSource('src/components/wall/ViewDimensionToggle.tsx');
    expect(toggleSource).toContain("defaultMode: StageDimensionMode = '3d'");
    expect(toggleSource).toContain('disabled3d');

    const wallSource = readSource('src/components/wall/WallExperience.tsx');
    expect(wallSource).toContain("useViewDimension('3d')");
    expect(wallSource).toContain('<ViewDimensionToggle');
    expect(wallSource).toContain('<ThreeWallStage');
    expect(wallSource).toContain('<CuteWallStage');
    expect(wallSource).toContain('ssr: false');

    const landingSource = readSource('src/components/landing/InteractiveWallPreview.tsx');
    expect(landingSource).toContain('useViewDimension("3d")');
    expect(landingSource).toContain('<ViewDimensionToggle');
    expect(landingSource).toContain('<ThreeWallStage');
    expect(landingSource).toContain('ssr: false');
    expect(landingSource).toContain('enableWheelZoom={false}');
  });
});
