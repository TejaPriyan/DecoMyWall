import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCENE_GIFT_SLOTS, type SceneLayoutKey } from '@/components/artwork/CuteSceneStage';
import {
  getSceneStageTitle,
  getWallAtmosphere,
  getWallAtmosphereCssVars,
  WALL_ATMOSPHERE_LIST,
  WALL_ATMOSPHERE_ORDER,
} from '@/config/wall-atmospheres';
import type { ThemeKey } from '@/types/yearwoven';

const ROOT = process.cwd();
const PERSISTED_THEME_KEYS: readonly ThemeKey[] = [
  'midnight-lantern',
  'botanical-pine',
  'coral-dusk',
  'lavender-twilight',
  'warm-paper',
];

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('wall atmospheres, clean scene titles, and single-screen UX', () => {
  it('covers every persisted ThemeKey with distinct skies and 3D tree palettes', () => {
    expect(WALL_ATMOSPHERE_ORDER).toHaveLength(PERSISTED_THEME_KEYS.length);
    expect(WALL_ATMOSPHERE_LIST).toHaveLength(PERSISTED_THEME_KEYS.length);

    const skyTops = new Set<string>();
    const leafColors = new Set<number>();

    for (const key of PERSISTED_THEME_KEYS) {
      const mood = getWallAtmosphere(key);
      expect(mood.key).toBe(key);
      expect(mood.three.skyStops).toHaveLength(4);
      expect(mood.three.treeBaubleHexes).toHaveLength(4);
      skyTops.add(mood.skyTop);
      leafColors.add(mood.three.treeLeafAHex);

      const treeVars = getWallAtmosphereCssVars(key, 'wish_tree');
      const wallVars = getWallAtmosphereCssVars(key, 'memory_wall');
      expect(treeVars['--yw-sky-top']).toBe(mood.skyTop);
      expect(wallVars['--yw-sky-top']).not.toBe(treeVars['--yw-sky-top']);
    }

    expect(skyTops.size).toBe(PERSISTED_THEME_KEYS.length);
    expect(leafColors.size).toBe(PERSISTED_THEME_KEYS.length);
    expect(getWallAtmosphere('unknown-key').key).toBe('midnight-lantern');
  });

  it('formats clean DecoMyTree-style stage titles without verbose prefixes', () => {
    expect(getSceneStageTitle('Teja', 'wish_tree')).toBe("Teja's tree");
    expect(getSceneStageTitle('Teja', 'memory_wall')).toBe("Teja's wall");
    expect(getSceneStageTitle('Teja', 'constellation')).toBe("Teja's house");
    expect(getSceneStageTitle("Teja's", 'wish_tree')).toBe("Teja's tree");
    expect(getSceneStageTitle('   ', 'wish_tree')).toBe("Friend's tree");
    expect(getSceneStageTitle('Teja', 'wish_tree')).not.toContain('Moments from');
  });

  it('keeps 2D SCENE_GIFT_SLOTS spaced widely enough to prevent sender pill overlaps', () => {
    const layouts: SceneLayoutKey[] = ['wish_tree', 'memory_wall', 'constellation'];

    for (const layout of layouts) {
      const slots = SCENE_GIFT_SLOTS[layout];
      expect(slots).toHaveLength(12);

      // Group slots into approximate horizontal rows (within 6% vertical tolerance)
      const rows: Array<Array<{ x: number; y: number }>> = [];
      for (const slot of slots) {
        expect(slot.x).toBeGreaterThanOrEqual(14);
        expect(slot.x).toBeLessThanOrEqual(86);
        const existingRow = rows.find((row) => Math.abs(row[0].y - slot.y) <= 6);
        if (existingRow) {
          existingRow.push(slot);
        } else {
          rows.push([slot]);
        }
      }

      for (const row of rows) {
        const sorted = [...row].sort((a, b) => a.x - b.x);
        for (let i = 1; i < sorted.length; i += 1) {
          const gap = sorted[i].x - sorted[i - 1].x;
          expect(
            gap,
            `Row gap too narrow (${gap}%) in ${layout} between x=${sorted[i - 1].x} and x=${sorted[i].x}`
          ).toBeGreaterThanOrEqual(20);
        }
      }
    }
  });

  it('removes pagination jump clutter and wires seamless sky, music, replay, and mood picker', () => {
    const wallSource = readSource('src/components/wall/WallExperience.tsx');
    expect(wallSource).not.toContain('wall-page-jump');
    expect(wallSource).toContain('getSceneStageTitle');
    expect(wallSource).toContain('WallAtmosphereOverlay');
    expect(wallSource).toContain('AmbientMusicBoxPlayer');
    expect(wallSource).toContain('Replay');
    expect(wallSource).toContain('seamless');
    expect(wallSource).toContain('WALL_ATMOSPHERE_LIST');

    const cuteStageSource = readSource('src/components/wall/CuteWallStage.tsx');
    expect(cuteStageSource).toContain('yw-gift-drop');
    expect(cuteStageSource).toContain('rotate(${slot.tilt}deg)');
    expect(cuteStageSource).not.toContain('translate(-50%, -50%) rotate(');

    const wizardSource = readSource('src/components/wizard/CreateWallWizard.tsx');
    expect(wizardSource).toContain('WALL_ATMOSPHERE_LIST');
    expect(wizardSource).toContain('WallAtmosphereOverlay');
    expect(wizardSource).toContain('Background &amp; tree color');
  });
});
