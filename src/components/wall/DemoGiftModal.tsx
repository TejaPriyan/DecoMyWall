'use client';

import * as React from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CuteGiftCharm,
  GiftIcon,
  SparkIcon,
} from '@/components/artwork';
import { Alert, Button, Input, Modal, Select, Textarea } from '@/components/ui';
import {
  FLOOR_GIFT_VARIANTS,
  getFloorGiftRowTitle,
  getGiftPlacementBadge,
  getMessageFontMeta,
  getOrnamentMeta,
  getPaperStyleMeta,
  isFloorGiftVariant,
  MEMORY_YEAR,
  MESSAGE_FONTS,
  MONTHS,
  ORNAMENTS,
  PAPER_STYLES,
  WISH_YEAR,
} from '@/config/brand';
import type {
  LayoutKey,
  MessageFontKey,
  OrnamentVariant,
  PaperStyleKey,
  PublicContributionDTO,
} from '@/types/yearwoven';
import { FROSTED_PINE_MODAL_CLASS } from './wall-utils';

export interface DemoGiftModalProps {
  open: boolean;
  recipientName: string;
  wallId: string;
  layoutKey?: LayoutKey;
  onClose: () => void;
  onAddGift: (gift: PublicContributionDTO) => void;
}

const DEMO_GIFT_GROUPS: ReadonlyArray<{
  id: string;
  title: string;
  isFloorRow?: boolean;
  keys: readonly OrnamentVariant[];
}> = [
  {
    id: 'under-scene-boxes',
    title: 'Gift Boxes (Under the Scene)',
    isFloorRow: true,
    keys: FLOOR_GIFT_VARIANTS,
  },
  {
    id: 'shining',
    title: 'Shining Plushies & Jewels',
    keys: [
      'crystal-bunny',
      'sparkle-bear',
      'golden-heart',
      'shooting-star',
      'fairy-jar',
      'velvet-choco-box',
      'plush-teddy',
      'snowglobe',
    ],
  },
  {
    id: 'sweets',
    title: 'Chocolates & Sweets',
    keys: [
      'strawberry-choco',
      'truffle-box',
      'matcha-choco',
      'chocolate-bonbon',
      'strawberry-cupcake',
      'hot-cocoa',
      'caramel-macaron',
      'candy-lollipop',
    ],
  },
  {
    id: 'keepsakes',
    title: 'Letters, Photos & Lights',
    keys: [
      'love-letter',
      'mini-polaroid',
      'folded-note',
      'knitted-mitten',
      'lantern',
      'crescent',
      'star-charm',
      'botanical-leaf',
      'woven-medallion',
    ],
  },
];

export function DemoGiftModal({
  open,
  recipientName,
  wallId,
  layoutKey = 'wish_tree',
  onClose,
  onAddGift,
}: DemoGiftModalProps) {
  const [step, setStep] = React.useState<1 | 2>(1);
  const [ornament, setOrnament] = React.useState<OrnamentVariant>('crimson-gift-box');
  const [font, setFont] = React.useState<MessageFontKey>('handwritten');
  const [paper, setPaper] = React.useState<PaperStyleKey>('strawberry-polka');
  const [nickname, setNickname] = React.useState('');
  const [memoryText, setMemoryText] = React.useState('');
  const [wishText, setWishText] = React.useState('');
  const [memoryMonth, setMemoryMonth] = React.useState('12');
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setStep(1);
      setOrnament('crimson-gift-box');
      setFont('handwritten');
      setPaper('strawberry-polka');
      setNickname('');
      setMemoryText('');
      setWishText('');
      setMemoryMonth('12');
      setError(null);
    }
  }, [open]);

  const fontMeta = getMessageFontMeta(font);
  const paperMeta = getPaperStyleMeta(paper);
  const ornamentMeta = getOrnamentMeta(ornament);

  const handleHangDemo = (event: React.FormEvent) => {
    event.preventDefault();
    if (!memoryText.trim() && !wishText.trim()) {
      setError(
        `Write a quick ${MEMORY_YEAR} memory or ${WISH_YEAR} wish to tuck inside your gift!`
      );
      return;
    }

    const demoContribution: PublicContributionDTO = {
      id: `demo-${Date.now()}`,
      wall_id: wallId,
      display_name: nickname.trim() || 'You',
      is_anonymous: false,
      contribution_type:
        memoryText.trim() && wishText.trim()
          ? 'both'
          : memoryText.trim()
            ? 'memory'
            : 'wish',
      memory_text: memoryText.trim() || null,
      wish_text: wishText.trim() || null,
      shared_plan_text: null,
      open_when_prompt: null,
      open_when_text: null,
      open_when_reveal_at: null,
      is_open_when_locked: false,
      is_sealed: false,
      memory_month: memoryMonth ? Number(memoryMonth) : null,
      memory_date_label: memoryMonth
        ? MONTHS[Number(memoryMonth) - 1]?.label ?? null
        : null,
      ornament_variant: ornament,
      message_font: font,
      paper_style: paper,
      media: [],
      created_at: new Date().toISOString(),
    };

    onAddGift(demoContribution);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        step === 1
          ? `Pick a free gift or present box for ${recipientName}`
          : 'Write on stationery & place gift'
      }
      description={`All ${ORNAMENTS.length} hanging charms & under-scene gift boxes are 100% free. Local preview — create your own wall to save & share!`}
      size="md"
      className={FROSTED_PINE_MODAL_CLASS}
    >
      {step === 1 ? (
        <div className="space-y-4">
          {/* Selected shining preview header */}
          <div className="flex items-center gap-3.5 rounded-[20px] border border-white/15 bg-white/[0.06] p-3.5">
            <CuteGiftCharm
              variant={ornament}
              size={66}
              shining={Boolean(ornamentMeta.isShining)}
              selected
              animated
              className="shrink-0"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="yw-font-display text-base font-semibold text-[#f5f8f4]">
                  {ornamentMeta.label}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#d2b579]/20 border border-[#d2b579]/50 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-[#f3dfb1]">
                  <SparkIcon size={10} />
                  <span>100% Free</span>
                </span>
                <span
                  className={[
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.62rem] font-semibold',
                    isFloorGiftVariant(ornament)
                      ? 'border-[#f09bb4]/60 bg-[#f09bb4]/20 text-[#ffe3ec]'
                      : 'border-white/20 bg-white/10 text-[#dcebe6]',
                  ].join(' ')}
                >
                  <GiftIcon size={9} />
                  <span>{getGiftPlacementBadge(ornament, layoutKey)}</span>
                </span>
              </div>
              <p className="text-xs text-[#c2d4cd] leading-snug">
                {ornamentMeta.description}
              </p>
            </div>
          </div>

          {/* 4 horizontal scrollable frosted glass-tile rows covering all 32 FREE gifts */}
          <div className="space-y-3.5">
            {DEMO_GIFT_GROUPS.map((group) => {
              const groupTitle = group.isFloorRow
                ? getFloorGiftRowTitle(layoutKey)
                : group.title;
              return (
                <div key={group.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#f5f8f4]">
                      {groupTitle}
                    </p>
                    <span className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#d2b579]">
                      {group.isFloorRow ? 'UNDER SCENE · FREE' : 'FREE'}
                    </span>
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-1.5">
                    {group.keys.map((key) => {
                      const meta = getOrnamentMeta(key);
                      const selected = ornament === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={selected}
                          data-selected={selected ? 'true' : 'false'}
                          onClick={() => setOrnament(key)}
                          className="yw-glass-tile shrink-0 w-[86px] flex flex-col items-center rounded-[18px] p-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]"
                        >
                          <CuteGiftCharm
                            variant={key}
                            size={48}
                            shining={Boolean(meta.isShining)}
                            selected={selected}
                            animated={selected}
                          />
                          <span className="mt-1 text-[0.64rem] font-semibold text-[#f5f8f4] leading-tight line-clamp-2">
                            {meta.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <Button
            type="button"
            variant="primary"
            size="md"
            fullWidth
            rightIcon={<ArrowRightIcon size={15} />}
            onClick={() => setStep(2)}
          >
            Write note on stationery
          </Button>
        </div>
      ) : (
        <form onSubmit={handleHangDemo} className="space-y-3.5">
          <Button
            type="button"
            variant="glass"
            size="sm"
            leftIcon={<ArrowLeftIcon size={14} />}
            onClick={() => setStep(1)}
          >
            Change gift ({ornamentMeta.label})
          </Button>

          {error ? <Alert variant="error">{error}</Alert> : null}

          <div className="space-y-1.5">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-[#c2d4cd]">
              Font
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MESSAGE_FONTS.map((f) => {
                const active = font === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFont(f.key)}
                    className={[
                      'rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-[#c74449] text-white border-[#c74449]'
                        : 'bg-white/10 text-[#f5f8f4] border-white/15 hover:border-[#d2b579]/60',
                    ].join(' ')}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-[#c2d4cd]">
              Stationery paper
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PAPER_STYLES.map((p) => {
                const active = paper === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPaper(p.key)}
                    className={[
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors',
                      active
                        ? 'border-[#d2b579] bg-[#d2b579]/20 text-[#f5f8f4]'
                        : 'border-white/15 bg-white/10 text-[#f5f8f4]',
                    ].join(' ')}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: p.previewBg }}
                    />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={['rounded-[20px] p-4 space-y-3', paperMeta.cssClass].join(' ')}>
            <div className="flex items-center gap-2.5">
              <CuteGiftCharm
                variant={ornament}
                size={46}
                shining={Boolean(ornamentMeta.isShining)}
                animated
              />
              <p className="yw-font-display text-sm font-semibold text-[var(--yw-ink)]">
                Dear {recipientName},
              </p>
            </div>

            <Textarea
              id="demo-gift-memory"
              name="demoMemoryText"
              label={`A ${MEMORY_YEAR} memory`}
              value={memoryText}
              onChange={(e) => setMemoryText(e.target.value)}
              rows={2}
              placeholder="Write a sweet memory from 2026..."
              className={fontMeta.cssClass}
            />

            <Textarea
              id="demo-gift-wish"
              name="demoWishText"
              label={`A wish for ${WISH_YEAR}`}
              value={wishText}
              onChange={(e) => setWishText(e.target.value)}
              rows={2}
              placeholder="Wishing you a joyful 2027..."
              className={fontMeta.cssClass}
            />

            <div className="grid grid-cols-2 gap-2.5">
              <Input
                id="demo-gift-from"
                name="demoDisplayName"
                label="From"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Your name"
                maxLength={40}
              />
              <Select
                id="demo-gift-month"
                name="demoMemoryMonth"
                label="Month"
                value={memoryMonth}
                onChange={(e) => setMemoryMonth(e.target.value)}
                options={MONTHS.map((m) => ({ value: String(m.value), label: m.label }))}
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            leftIcon={<CheckIcon size={16} />}
          >
            Hang Demo Gift on {recipientName}&rsquo;s Wall
          </Button>
        </form>
      )}
    </Modal>
  );
}
