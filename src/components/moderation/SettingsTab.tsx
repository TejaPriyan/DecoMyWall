'use client';

import * as React from 'react';
import {
  CheckIcon,
  ClockIcon,
  CuteTopper,
  DeleteIcon,
  EyeOffIcon,
  KeyIcon,
  LockIcon,
  UnlockIcon,
  WarningIcon,
} from '@/components/artwork';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  Select,
  Textarea,
  Toggle,
} from '@/components/ui';
import { parseDatetimeLocalToIso } from '@/components/wall/wall-utils';
import {
  COVERS,
  DEFAULT_MEMORY_PROMPT,
  DEFAULT_WISH_PROMPT,
  FIELD_LIMITS,
  LAYOUTS,
  TOPPERS,
} from '@/config/brand';
import { WALL_ATMOSPHERE_LIST } from '@/config/wall-atmospheres';
import type {
  ApiErrorResponse,
  ApprovalMode,
  CoverKey,
  LayoutKey,
  ThemeKey,
  TopperKey,
  UpdateWallInput,
  VisibilityMode,
  WallStatus,
  WallSummary,
} from '@/types/yearwoven';

export interface SettingsTabProps {
  wall: WallSummary;
  onUpdated: (updated: WallSummary) => void;
  onRequestDeleteWall?: () => void;
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function SettingsTab({
  wall,
  onUpdated,
  onRequestDeleteWall,
}: SettingsTabProps) {
  const [recipientName, setRecipientName] = React.useState(wall.recipient_display_name);
  const [title, setTitle] = React.useState(wall.title ?? '');
  const [relationshipNote, setRelationshipNote] = React.useState(
    wall.relationship_note ?? ''
  );
  const [themeKey, setThemeKey] = React.useState<ThemeKey>(wall.theme_key);
  const [layoutKey, setLayoutKey] = React.useState<LayoutKey>(wall.layout_key);
  const [coverKey, setCoverKey] = React.useState<CoverKey>(wall.cover_key);
  const [topperKey, setTopperKey] = React.useState<TopperKey>(
    wall.topper_key ?? 'star'
  );
  const [promptMemory, setPromptMemory] = React.useState(wall.prompt_memory ?? '');
  const [promptWish, setPromptWish] = React.useState(wall.prompt_wish ?? '');
  const [visibilityMode, setVisibilityMode] = React.useState<VisibilityMode>(
    wall.visibility_mode
  );
  const [approvalMode, setApprovalMode] = React.useState<ApprovalMode>(
    wall.approval_mode
  );
  const [allowPhotos, setAllowPhotos] = React.useState(wall.allow_photos);
  const [allowAnonymous, setAllowAnonymous] = React.useState(wall.allow_anonymous);
  const [hideSenderNames, setHideSenderNames] = React.useState(
    Boolean(wall.hide_sender_names_from_visitors)
  );
  const [status, setStatus] = React.useState<WallStatus>(wall.status);
  const [revealAtLocal, setRevealAtLocal] = React.useState(
    toDatetimeLocalValue(wall.reveal_at)
  );
  const [submissionsCloseLocal, setSubmissionsCloseLocal] = React.useState(
    toDatetimeLocalValue(wall.submissions_close_at)
  );

  const [newPin, setNewPin] = React.useState('');
  const [savingSettings, setSavingSettings] = React.useState(false);
  const [savingPin, setSavingPin] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    setRecipientName(wall.recipient_display_name);
    setTitle(wall.title ?? '');
    setRelationshipNote(wall.relationship_note ?? '');
    setThemeKey(wall.theme_key);
    setLayoutKey(wall.layout_key);
    setCoverKey(wall.cover_key);
    setTopperKey(wall.topper_key ?? 'star');
    setPromptMemory(wall.prompt_memory ?? '');
    setPromptWish(wall.prompt_wish ?? '');
    setVisibilityMode(wall.visibility_mode);
    setApprovalMode(wall.approval_mode);
    setAllowPhotos(wall.allow_photos);
    setAllowAnonymous(wall.allow_anonymous);
    setHideSenderNames(Boolean(wall.hide_sender_names_from_visitors));
    setStatus(wall.status);
    setRevealAtLocal(toDatetimeLocalValue(wall.reveal_at));
    setSubmissionsCloseLocal(toDatetimeLocalValue(wall.submissions_close_at));
  }, [wall]);

  const patchWall = async (
    payload: UpdateWallInput,
    successMessage: string,
    mode: 'settings' | 'pin'
  ) => {
    if (mode === 'settings') setSavingSettings(true);
    else setSavingPin(true);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(`/api/walls/${encodeURIComponent(wall.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as
        | { wall?: WallSummary }
        | ApiErrorResponse;

      if (!response.ok) {
        setError((data as ApiErrorResponse).error || 'Could not save wall settings.');
        return false;
      }

      if ((data as { wall?: WallSummary }).wall) {
        onUpdated((data as { wall: WallSummary }).wall);
      }
      setFeedback(successMessage);
      return true;
    } catch {
      setError('A network error occurred while saving wall settings.');
      return false;
    } finally {
      if (mode === 'settings') setSavingSettings(false);
      else setSavingPin(false);
    }
  };

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!recipientName.trim()) {
      setError('Recipient display name cannot be empty.');
      return;
    }

    const parsedReveal = parseDatetimeLocalToIso(revealAtLocal);
    if (!parsedReveal.ok) {
      setError('Surprise Reveal date is invalid. Please pick a valid date and time.');
      return;
    }

    const parsedClose = parseDatetimeLocalToIso(submissionsCloseLocal);
    if (!parsedClose.ok) {
      setError('Close submissions date is invalid. Please pick a valid date and time.');
      return;
    }

    const payload: UpdateWallInput = {
      recipient_display_name: recipientName.trim(),
      title: title.trim() || null,
      relationship_note: relationshipNote.trim() || null,
      theme_key: themeKey,
      layout_key: layoutKey,
      cover_key: coverKey,
      topper_key: topperKey,
      prompt_memory: promptMemory.trim() || null,
      prompt_wish: promptWish.trim() || null,
      visibility_mode: visibilityMode,
      approval_mode: approvalMode,
      allow_photos: allowPhotos,
      allow_anonymous: allowAnonymous,
      hide_sender_names_from_visitors: hideSenderNames,
      status,
      reveal_at: parsedReveal.iso,
      submissions_close_at: parsedClose.iso,
    };

    await patchWall(payload, 'Wall settings and privacy preferences saved.', 'settings');
  };

  const handleSetPin = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = newPin.trim();
    if (cleaned.length < FIELD_LIMITS.pinMin || cleaned.length > FIELD_LIMITS.pinMax) {
      setError(
        `Wall PIN must be between ${FIELD_LIMITS.pinMin} and ${FIELD_LIMITS.pinMax} characters.`
      );
      return;
    }

    const ok = await patchWall(
      { pin: cleaned },
      wall.has_pin ? 'Wall PIN updated.' : 'Wall PIN enabled.',
      'pin'
    );
    if (ok) setNewPin('');
  };

  const handleClearPin = async () => {
    await patchWall(
      { clear_pin: true },
      'Wall PIN removed. Anyone with the link can open this wall without a PIN.',
      'pin'
    );
  };

  return (
    <div className="space-y-5">
      {error ? (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      ) : null}
      {feedback ? (
        <Alert variant="success" onDismiss={() => setFeedback(null)}>
          {feedback}
        </Alert>
      ) : null}

      <form onSubmit={handleSaveSettings} className="space-y-5">
        <Card variant="default" padding="md" className="space-y-4">
          <h3 className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]">
            Wall scene, topper &amp; style
          </h3>

          <Input
            label="Recipient display name"
            required
            value={recipientName}
            onChange={(event) => setRecipientName(event.target.value)}
            maxLength={FIELD_LIMITS.recipientDisplayName}
          />

          <Input
            label="Wall title (optional)"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={FIELD_LIMITS.wallTitle}
            placeholder={`${recipientName || 'Friend'}'s tree`}
          />

          <Textarea
            label="Subtitle or cozy greeting (optional)"
            value={relationshipNote}
            onChange={(event) => setRelationshipNote(event.target.value)}
            maxLength={FIELD_LIMITS.relationshipNote}
            rows={2}
          />

          <Select
            label="Wall, Tree, or House scene"
            value={layoutKey}
            onChange={(event) => setLayoutKey(event.target.value as LayoutKey)}
            options={LAYOUTS.map((l) => ({ value: l.key, label: l.label }))}
          />

          {/* Visual Background Sky & Tree Mood Picker */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[var(--yw-ink)]">
              Background sky &amp; tree color mood
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WALL_ATMOSPHERE_LIST.map((mood) => {
                const selected = themeKey === mood.key;
                return (
                  <button
                    key={mood.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setThemeKey(mood.key)}
                    className={[
                      'flex items-center gap-2 rounded-[16px] border-2 px-2.5 py-2 text-left transition-all',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
                      selected
                        ? 'border-[var(--yw-accent)] bg-[var(--yw-accent-soft)]'
                        : 'border-[var(--yw-border)] bg-[var(--yw-surface)] hover:border-[var(--yw-border-strong)]',
                    ].join(' ')}
                  >
                    <span
                      aria-hidden="true"
                      className="h-6 w-6 shrink-0 rounded-full border border-black/15 shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${mood.previewSwatches[0]} 0%, ${mood.previewSwatches[1]} 55%, ${mood.previewSwatches[2]} 100%)`,
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-[var(--yw-ink)] leading-tight truncate">
                        {mood.label}
                      </span>
                      <span className="block text-[0.65rem] text-[var(--yw-ink-muted)] leading-tight truncate">
                        {mood.treeMoodLabel}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Cute Topper Picker (6 ALL-FREE toppers) */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[var(--yw-ink)]">
              Free scene topper
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {TOPPERS.map((topper) => {
                const selected = topperKey === topper.key;
                return (
                  <button
                    key={topper.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTopperKey(topper.key)}
                    className={[
                      'flex flex-col items-center rounded-[18px] border-2 p-2 text-center transition-all',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
                      selected
                        ? 'border-[var(--yw-accent)] bg-[var(--yw-accent-soft)]'
                        : 'border-[var(--yw-border)] bg-[var(--yw-surface)] hover:border-[var(--yw-border-strong)]',
                    ].join(' ')}
                  >
                    <CuteTopper topperKey={topper.key} size={38} animated={selected} />
                    <span className="mt-1 text-[0.66rem] font-semibold text-[var(--yw-ink)] leading-tight">
                      {topper.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Select
            label="Poster / cover accent"
            value={coverKey}
            onChange={(event) => setCoverKey(event.target.value as CoverKey)}
            options={COVERS.map((c) => ({ value: c.key, label: c.label }))}
          />

          <Input
            label="2026 memory prompt"
            value={promptMemory}
            onChange={(event) => setPromptMemory(event.target.value)}
            maxLength={FIELD_LIMITS.prompt}
            placeholder={DEFAULT_MEMORY_PROMPT}
          />
          <Input
            label="2027 wish prompt"
            value={promptWish}
            onChange={(event) => setPromptWish(event.target.value)}
            maxLength={FIELD_LIMITS.prompt}
            placeholder={DEFAULT_WISH_PROMPT}
          />
        </Card>

        <Card variant="default" padding="md" className="space-y-4">
          <div className="space-y-1">
            <h3 className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]">
              Secret notes, posting &amp; schedule
            </h3>
            <p className="text-xs text-[var(--yw-ink-muted)] leading-relaxed">
              Unlisted links are never indexed by search engines. With Secret Gifts mode, friends see all the cute charms hanging on the wall while only you can read the notes inside.
            </p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-[var(--yw-ink)]">
              Who can read the notes inside gifts?
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    value: 'gifts_only' as VisibilityMode,
                    title: 'Secret notes ON (Hide from friends)',
                    desc: 'Friends see hanging gifts; only you can read the messages inside.',
                    badge: 'Recommended',
                    Icon: LockIcon,
                  },
                  {
                    value: 'link_can_view' as VisibilityMode,
                    title: 'Open wall (Everyone can read)',
                    desc: 'Anyone with the wall link can open and read all published notes.',
                    badge: null,
                    Icon: UnlockIcon,
                  },
                  {
                    value: 'creator_only' as VisibilityMode,
                    title: 'Hide whole wall (Only me)',
                    desc: 'Completely hidden from guests until you open it again.',
                    badge: null,
                    Icon: EyeOffIcon,
                  },
                  {
                    value: 'recipient_reveal' as VisibilityMode,
                    title: 'Surprise Reveal (Countdown)',
                    desc: 'Notes stay sealed with a countdown until your reveal date.',
                    badge: null,
                    Icon: ClockIcon,
                  },
                ] as const
              ).map(({ value, title: optTitle, desc, badge, Icon }) => {
                const selected = visibilityMode === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setVisibilityMode(value)}
                    className={[
                      'flex items-start gap-2.5 rounded-[18px] border-2 p-3 text-left transition-all',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
                      selected
                        ? 'border-[var(--yw-accent)] bg-[var(--yw-accent-soft)]'
                        : 'border-[var(--yw-border)] bg-[var(--yw-surface)] hover:border-[var(--yw-border-strong)]',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                        selected
                          ? 'bg-[var(--yw-accent)] text-white'
                          : 'bg-[var(--yw-bg-subtle)] text-[var(--yw-ink-muted)] border border-[var(--yw-border)]',
                      ].join(' ')}
                    >
                      {selected ? <CheckIcon size={13} /> : <Icon size={13} />}
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-[var(--yw-ink)] leading-snug">
                          {optTitle}
                        </span>
                        {badge ? (
                          <Badge variant="scheduled" size="sm" showDefaultIcon={false}>
                            {badge}
                          </Badge>
                        ) : null}
                      </span>
                      <span className="block text-[0.7rem] leading-relaxed text-[var(--yw-ink-muted)]">
                        {desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Select
            label="Contribution approval"
            value={approvalMode}
            onChange={(event) =>
              setApprovalMode(event.target.value as ApprovalMode)
            }
            options={[
              { value: 'immediate', label: 'Hang gifts immediately' },
              {
                value: 'creator_approval',
                label: 'Hold new gifts for my approval first',
              },
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Surprise Reveal date (optional)"
              type="datetime-local"
              value={revealAtLocal}
              onChange={(event) => setRevealAtLocal(event.target.value)}
              hint="Clear to unlock immediately."
            />
            <Input
              label="Close submissions at (optional)"
              type="datetime-local"
              value={submissionsCloseLocal}
              onChange={(event) => setSubmissionsCloseLocal(event.target.value)}
              hint="Leave empty to stay open."
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--yw-border)]">
            <Toggle
              label="Hide sender names from other visitors"
              description="Friends see gifts on your wall labeled 'Secret', while you (the wall creator) can always see who sent each gift."
              checked={hideSenderNames}
              onChange={setHideSenderNames}
            />
            <Toggle
              label="Accepting new gifts"
              description="Turn off to pause new gifts while keeping existing ones on the wall."
              checked={status === 'active'}
              onChange={(checked) => setStatus(checked ? 'active' : 'closed')}
              onLabel="Open"
              offLabel="Closed"
            />
            <Toggle
              label="Allow photo uploads"
              description="Friends can attach up to 3 JPEG, PNG, or WebP photos (EXIF stripped)."
              checked={allowPhotos}
              onChange={setAllowPhotos}
            />
            <Toggle
              label="Allow secret (anonymous) gifts"
              description="Friends can hide their nickname and hang a gift as Secret."
              checked={allowAnonymous}
              onChange={setAllowAnonymous}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={savingSettings}
            loadingText="Saving changes..."
            leftIcon={<CheckIcon size={16} />}
          >
            Save wall settings
          </Button>
        </Card>
      </form>

      <Card variant="default" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="yw-font-display text-lg font-semibold text-[var(--yw-ink)] inline-flex items-center gap-2">
              <LockIcon size={17} className="text-[var(--yw-accent)]" />
              <span>Wall PIN protection</span>
            </h3>
            <p className="text-xs text-[var(--yw-ink-muted)]">
              Optional shared passcode required before guests open or add gifts.
            </p>
          </div>
          <Badge variant={wall.has_pin ? 'published' : 'neutral'}>
            {wall.has_pin ? 'PIN enabled' : 'No PIN'}
          </Badge>
        </div>

        <form onSubmit={handleSetPin} className="space-y-3">
          <Input
            label={wall.has_pin ? 'Set a new PIN' : 'Create a wall PIN'}
            type="password"
            autoComplete="new-password"
            value={newPin}
            onChange={(event) => setNewPin(event.target.value)}
            maxLength={FIELD_LIMITS.pinMax}
            leftAdornment={<KeyIcon size={15} />}
            placeholder={`${FIELD_LIMITS.pinMin}-${FIELD_LIMITS.pinMax} characters`}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              loading={savingPin}
              loadingText="Updating PIN..."
            >
              {wall.has_pin ? 'Update PIN' : 'Enable PIN'}
            </Button>
            {wall.has_pin ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={savingPin}
                onClick={() => void handleClearPin()}
              >
                Remove PIN
              </Button>
            ) : null}
          </div>
        </form>
      </Card>

      {onRequestDeleteWall ? (
        <Card
          variant="bordered"
          padding="md"
          className="space-y-3 border-[var(--yw-danger)]/45"
        >
          <div className="flex items-center gap-2 text-[var(--yw-danger)]">
            <WarningIcon size={17} />
            <h3 className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]">
              Delete this wall
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--yw-ink-muted)]">
            Permanently remove this wall, all hanging gift notes, and all uploaded photos from private storage.
          </p>
          <Button
            type="button"
            variant="danger"
            size="sm"
            leftIcon={<DeleteIcon size={14} />}
            onClick={onRequestDeleteWall}
          >
            Delete wall permanently
          </Button>
        </Card>
      ) : null}
    </div>
  );
}
