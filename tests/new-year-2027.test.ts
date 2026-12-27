import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildNewYearInviteCopy,
  formatCompactNewYearPill,
  getEffectiveNewYearTarget,
  getNewYearCardHeadline,
  NEW_YEAR_2027_ART_PATH,
  NEW_YEAR_2027_LOCAL_INPUT,
} from '@/lib/new-year-2027';

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const ROOT = process.cwd();

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

describe('New Year 2027 countdown, fireworks, and cute share card', () => {
  it('formats compact countdown pills cleanly without clutter or emojis', () => {
    expect(
      formatCompactNewYearPill(
        { isPast: false, days: 4, hours: 11, minutes: 20, seconds: 5, summary: '' },
        true,
        false
      )
    ).toBe('2027 · 4d 11h');

    expect(
      formatCompactNewYearPill(
        { isPast: false, days: 0, hours: 5, minutes: 12, seconds: 44, summary: '' },
        true,
        false
      )
    ).toBe('2027 · 5h 12m');

    expect(
      formatCompactNewYearPill(
        { isPast: false, days: 0, hours: 0, minutes: 3, seconds: 9, summary: '' },
        true,
        false
      )
    ).toBe('2027 · 03:09');

    expect(
      formatCompactNewYearPill(
        { isPast: true, days: 0, hours: 0, minutes: 0, seconds: 0, summary: 'Unlocked' },
        true,
        true
      )
    ).toBe('Happy 2027!');
  });

  it('resolves custom reveal_at when provided and falls back to Jan 1, 2027', () => {
    const customReveal = '2027-01-01T12:00:00.000Z';
    const before = Date.parse('2026-12-31T12:00:00.000Z');
    const after = Date.parse('2027-01-01T13:00:00.000Z');

    const resBefore = getEffectiveNewYearTarget(customReveal, before);
    expect(resBefore.source).toBe('reveal_at');
    expect(resBefore.isMidnightReached).toBe(false);
    expect(resBefore.countdown.days).toBe(1);

    const resAfter = getEffectiveNewYearTarget(customReveal, after);
    expect(resAfter.source).toBe('reveal_at');
    expect(resAfter.isMidnightReached).toBe(true);

    const resDefault = getEffectiveNewYearTarget(null, before);
    expect(resDefault.source).toBe('new_year_2027');
    expect(NEW_YEAR_2027_LOCAL_INPUT).toBe('2027-01-01T00:00');
  });

  it('builds emoji-free 2027 headlines and friend invite messages', () => {
    const url = 'https://decomywall.mylittlepet.in/w/test-slug';
    const beforeCopy = buildNewYearInviteCopy('Maya', url, 'wish_tree', false);
    const afterCopy = buildNewYearInviteCopy('Maya', url, 'memory_wall', true);

    expect(beforeCopy).toContain('2027');
    expect(beforeCopy).toContain('Maya');
    expect(beforeCopy).toContain(url);
    expect(EMOJI_REGEX.test(beforeCopy)).toBe(false);

    expect(afterCopy).toContain('Happy New Year 2027');
    expect(afterCopy).toContain('Cozy Wall');
    expect(afterCopy).toContain(url);
    expect(EMOJI_REGEX.test(afterCopy)).toBe(false);

    const hlBefore = getNewYearCardHeadline('Maya', false);
    const hlAfter = getNewYearCardHeadline('Maya', true);
    expect(hlBefore).toBe('Wish Maya a Happy 2027!');
    expect(hlAfter).toBe('Happy 2027, Maya!');
    expect(EMOJI_REGEX.test(`${hlBefore} ${hlAfter}`)).toBe(false);
  });

  it('wires NewYear2027Modal, fireworks overlay, 2027 story card, and wizard preset cleanly', () => {
    expect(
      fs.existsSync(path.join(ROOT, 'public', NEW_YEAR_2027_ART_PATH.replace(/^\/+/, '')))
    ).toBe(true);

    const wallSource = readSource('src/components/wall/WallExperience.tsx');
    expect(wallSource).toContain('<NewYear2027Modal');
    expect(wallSource).toContain('<NewYearFireworksOverlay');
    expect(wallSource).toContain('compactNewYearLabel');

    const shareSource = readSource('src/components/wall/ShareWallModal.tsx');
    expect(shareSource).toContain('onOpenNewYear2027');

    const storyModalSource = readSource('src/components/wall/WallPhotoStoryModal.tsx');
    expect(storyModalSource).toContain('newyear2027');
    expect(storyModalSource).toContain('renderNewYear2027StoryCanvas');

    const wizardSource = readSource('src/components/wizard/CreateWallWizard.tsx');
    expect(wizardSource).toContain('NEW_YEAR_2027_LOCAL_INPUT');
  });
});
