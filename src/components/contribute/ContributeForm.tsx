'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  CuteGiftCharm,
  DeleteIcon,
  EnvelopeIcon,
  GiftIcon,
  LockIcon,
  PhotoIcon,
  ShieldIcon,
  SparkIcon,
  UploadIcon,
} from '@/components/artwork';
import {
  Alert,
  Badge,
  Button,
  buttonClasses,
  Card,
  EmptyState,
  Input,
  Textarea,
  Toggle,
} from '@/components/ui';
import {
  PinGate,
  getWallDisplayTitle,
  parseDatetimeLocalToIso,
} from '@/components/wall';
import {
  CONTRIBUTION_CONSENT_NOTICE,
  DEFAULT_MEMORY_PROMPT,
  DEFAULT_OPEN_WHEN_PROMPT,
  DEFAULT_PLAN_PROMPT,
  DEFAULT_WISH_PROMPT,
  FIELD_LIMITS,
  FLOOR_GIFT_VARIANTS,
  GIFTS_ONLY_CONSENT_NOTICE,
  getFloorGiftRowTitle,
  getGiftPlacementBadge,
  getLayoutMeta,
  getMessageFontMeta,
  getOrnamentMeta,
  getPaperStyleMeta,
  isFloorGiftVariant,
  MAX_PHOTOS_PER_CONTRIBUTION,
  MAX_PHOTO_SIZE_BYTES,
  MEMORY_YEAR,
  MESSAGE_FONTS,
  OPEN_WHEN_PROMPT_SUGGESTIONS,
  ORNAMENTS,
  PAPER_STYLES,
  WISH_YEAR,
} from '@/config/brand';
import {
  preparePhotoForUpload,
  validateSelectedImageFile,
} from '@/lib/media/client-optimize';
import type {
  ApiErrorResponse,
  MessageFontKey,
  OrnamentVariant,
  PaperStyleKey,
  SubmitContributionResponse,
  WallAccessResponse,
} from '@/types/yearwoven';

export interface ContributeFormProps {
  data: WallAccessResponse;
  slug: string;
  onRefresh: () => void | Promise<void>;
}

interface PendingPhoto {
  id: string;
  file: File;
  previewUrl: string;
  altText: string;
  wasOptimized?: boolean;
}

interface DraftPayload {
  displayName: string;
  isAnonymous: boolean;
  memoryText: string;
  wishText: string;
  memoryMonth: string;
  memoryDateLabel: string;
  sharedPlanText: string;
  openWhenPrompt: string;
  openWhenText: string;
  openWhenRevealLocal: string;
  ornamentVariant: OrnamentVariant;
  messageFont: MessageFontKey;
  paperStyle: PaperStyleKey;
}

const EMPTY_DRAFT: DraftPayload = {
  displayName: '',
  isAnonymous: false,
  memoryText: '',
  wishText: '',
  memoryMonth: '',
  memoryDateLabel: '',
  sharedPlanText: '',
  openWhenPrompt: '',
  openWhenText: '',
  openWhenRevealLocal: '',
  ornamentVariant: 'crystal-bunny',
  messageFont: 'handwritten',
  paperStyle: 'cream-lined',
};

const FREE_GIFT_PICKER_ROWS: ReadonlyArray<{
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

function getDraftStorageKey(slug: string): string {
  return `yearwoven:contribute-draft:${slug}`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ContributeForm({ data, slug, onRefresh }: ContributeFormProps) {
  const wall = data.wall;
  const wallTitle = getWallDisplayTitle(wall);
  const layoutMeta = getLayoutMeta(wall.layout_key);
  const draftKey = React.useMemo(() => getDraftStorageKey(slug), [slug]);

  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [ornamentVariant, setOrnamentVariant] =
    React.useState<OrnamentVariant>('crystal-bunny');
  const [messageFont, setMessageFont] = React.useState<MessageFontKey>('handwritten');
  const [paperStyle, setPaperStyle] = React.useState<PaperStyleKey>('cream-lined');

  const [displayName, setDisplayName] = React.useState('');
  const [isAnonymous, setIsAnonymous] = React.useState(false);
  const [memoryText, setMemoryText] = React.useState('');
  const [wishText, setWishText] = React.useState('');
  const [sharedPlanText, setSharedPlanText] = React.useState('');
  const [openWhenPrompt, setOpenWhenPrompt] = React.useState('');
  const [openWhenText, setOpenWhenText] = React.useState('');
  const [openWhenRevealLocal, setOpenWhenRevealLocal] = React.useState('');
  const [showExtrasDrawer, setShowExtrasDrawer] = React.useState(false);
  const [showScrollDownHint, setShowScrollDownHint] = React.useState(false);
  const [consentAccepted, setConsentAccepted] = React.useState(false);
  const [wantOwnWall, setWantOwnWall] = React.useState(true);

  const [photos, setPhotos] = React.useState<PendingPhoto[]>([]);
  const [optimizingPhotos, setOptimizingPhotos] = React.useState(false);
  const [photoError, setPhotoError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submissionResult, setSubmissionResult] =
    React.useState<SubmitContributionResponse | null>(null);
  const [draftNotice, setDraftNotice] = React.useState<string | null>(null);
  const [saveDraftEnabled, setSaveDraftEnabled] = React.useState(true);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const photosRef = React.useRef<PendingPhoto[]>(photos);
  photosRef.current = photos;

  React.useEffect(() => {
    return () => {
      for (const item of photosRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined' || step !== 1 || submissionResult) {
      setShowScrollDownHint(false);
      return;
    }

    const updateScrollHint = () => {
      const remaining =
        document.documentElement.scrollHeight -
        (window.scrollY + window.innerHeight);
      setShowScrollDownHint(remaining > 90);
    };

    updateScrollHint();
    window.addEventListener('scroll', updateScrollHint, { passive: true });
    window.addEventListener('resize', updateScrollHint);
    return () => {
      window.removeEventListener('scroll', updateScrollHint);
      window.removeEventListener('resize', updateScrollHint);
    };
  }, [step, submissionResult, showExtrasDrawer, photos.length]);

  const handleScrollDown = () => {
    if (typeof window === 'undefined') return;
    window.scrollBy({ top: 340, behavior: 'smooth' });
  };

  // Load harmless browser text draft on mount
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<DraftPayload>;
      const hasAnyText = Boolean(
        parsed.displayName ||
          parsed.memoryText ||
          parsed.wishText ||
          parsed.sharedPlanText ||
          parsed.openWhenText
      );
      if (!hasAnyText) return;

      setDisplayName(parsed.displayName ?? '');
      setIsAnonymous(wall.allow_anonymous ? Boolean(parsed.isAnonymous) : false);
      setMemoryText(parsed.memoryText ?? '');
      setWishText(parsed.wishText ?? '');
      setSharedPlanText(parsed.sharedPlanText ?? '');
      setOpenWhenPrompt(parsed.openWhenPrompt ?? '');
      setOpenWhenText(parsed.openWhenText ?? '');
      setOpenWhenRevealLocal(parsed.openWhenRevealLocal ?? '');
      if (parsed.sharedPlanText || parsed.openWhenText || parsed.openWhenPrompt) {
        setShowExtrasDrawer(true);
      }
      if (
        parsed.ornamentVariant &&
        ORNAMENTS.some((o) => o.key === parsed.ornamentVariant)
      ) {
        setOrnamentVariant(parsed.ornamentVariant);
      }
      if (
        parsed.messageFont &&
        MESSAGE_FONTS.some((f) => f.key === parsed.messageFont)
      ) {
        setMessageFont(parsed.messageFont);
      }
      if (
        parsed.paperStyle &&
        PAPER_STYLES.some((p) => p.key === parsed.paperStyle)
      ) {
        setPaperStyle(parsed.paperStyle);
      }
      setDraftNotice('Restored your unsent note draft from this browser.');
    } catch {
      // Ignore storage errors
    }
  }, [draftKey, wall.allow_anonymous]);

  // Persist harmless local text draft
  React.useEffect(() => {
    if (typeof window === 'undefined' || !saveDraftEnabled || submissionResult) return;
    const hasContent = Boolean(
      displayName.trim() ||
        memoryText.trim() ||
        wishText.trim() ||
        sharedPlanText.trim() ||
        openWhenText.trim() ||
        openWhenPrompt.trim()
    );
    try {
      if (!hasContent) {
        window.localStorage.removeItem(draftKey);
        return;
      }
      const draft: DraftPayload = {
        displayName,
        isAnonymous: wall.allow_anonymous ? isAnonymous : false,
        memoryText,
        wishText,
        memoryMonth: '',
        memoryDateLabel: '',
        sharedPlanText,
        openWhenPrompt,
        openWhenText,
        openWhenRevealLocal,
        ornamentVariant,
        messageFont,
        paperStyle,
      };
      window.localStorage.setItem(draftKey, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    draftKey,
    saveDraftEnabled,
    submissionResult,
    displayName,
    isAnonymous,
    memoryText,
    wishText,
    sharedPlanText,
    openWhenPrompt,
    openWhenText,
    openWhenRevealLocal,
    ornamentVariant,
    messageFont,
    paperStyle,
    wall.allow_anonymous,
  ]);

  const clearLocalDraft = React.useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore
      }
    }
  }, [draftKey]);

  const resetForm = () => {
    setStep(1);
    setDisplayName(EMPTY_DRAFT.displayName);
    setIsAnonymous(EMPTY_DRAFT.isAnonymous);
    setMemoryText(EMPTY_DRAFT.memoryText);
    setWishText(EMPTY_DRAFT.wishText);
    setSharedPlanText(EMPTY_DRAFT.sharedPlanText);
    setOpenWhenPrompt(EMPTY_DRAFT.openWhenPrompt);
    setOpenWhenText(EMPTY_DRAFT.openWhenText);
    setOpenWhenRevealLocal(EMPTY_DRAFT.openWhenRevealLocal);
    setOrnamentVariant(EMPTY_DRAFT.ornamentVariant);
    setMessageFont(EMPTY_DRAFT.messageFont);
    setPaperStyle(EMPTY_DRAFT.paperStyle);
    setShowExtrasDrawer(false);
    setConsentAccepted(false);
    setWantOwnWall(true);
    for (const item of photos) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setPhotos([]);
    setPhotoError(null);
    setFieldErrors({});
    setSubmitError(null);
    setDraftNotice(null);
    clearLocalDraft();
  };

  if (data.access === 'requires_pin' || data.requiresPin) {
    return (
      <div className="px-4 py-8 text-[#f5f8f4]">
        <PinGate
          slug={slug}
          recipientName={wall.recipient_display_name}
          wallTitle={wallTitle}
          actionDescription={`Enter the wall PIN before hanging a gift for ${wall.recipient_display_name}.`}
          onUnlocked={onRefresh}
        />
      </div>
    );
  }

  if (data.access === 'not_found') {
    return (
      <div className="px-4 py-12 text-[#f5f8f4]">
        <EmptyState
          eyebrow="Wall Not Found"
          title="This memory wall link is no longer active"
          description="Double-check the link sent to you, or ask the wall owner for a fresh link."
          action={
            <Link href="/" className={buttonClasses({ variant: 'primary' })}>
              Back to Deco My Wall
            </Link>
          }
        />
      </div>
    );
  }

  if (!wall.is_accepting_contributions || wall.status !== 'active') {
    return (
      <div className="px-4 py-12 text-[#f5f8f4]">
        <EmptyState
          eyebrow="Submissions Closed"
          title={`Submissions for ${wall.recipient_display_name} are closed`}
          description="New gifts are paused on this wall, though you can still visit and admire the scene."
          action={
            <Link
              href={`/w/${wall.random_slug}`}
              className={buttonClasses({ variant: 'primary' })}
            >
              View the wall
            </Link>
          }
        />
      </div>
    );
  }

  const ornamentMeta = getOrnamentMeta(ornamentVariant);
  const fontMeta = getMessageFontMeta(messageFont);
  const paperMeta = getPaperStyleMeta(paperStyle);
  const isGiftsOnly = wall.visibility_mode === 'gifts_only';

  // Joyful Viral Success Screen (only after confirmed 201 server response)
  if (submissionResult) {
    const isPending = submissionResult.moderationStatus === 'pending';

    return (
      <div className="flex-1 flex flex-col justify-center px-4 py-8 text-[#f5f8f4]">
        <Card
          variant="elevated"
          padding="lg"
          className="yw-pop-in text-center space-y-5 bg-[#12332d]/95 border-white/15 text-[#f5f8f4]"
        >
          <div className="flex justify-center pt-1">
            <div
              style={{
                filter: 'drop-shadow(0 14px 22px rgba(0, 0, 0, 0.4))',
              }}
            >
              <CuteGiftCharm
                variant={ornamentVariant}
                size={108}
                shining={Boolean(ornamentMeta.isShining)}
                selected
                animated
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-center">
              <Badge variant={isPending ? 'pending' : 'published'} size="md">
                {isPending ? 'Waiting for owner approval' : 'Hanging on the wall!'}
              </Badge>
            </div>
            <h1 className="yw-font-display text-2xl sm:text-3xl font-semibold text-[#f5f8f4] leading-tight">
              {isPending
                ? `Your ${ornamentMeta.label} was sent to ${wall.recipient_display_name}!`
                : `Your ${ornamentMeta.label} is hanging on ${wall.recipient_display_name}'s ${layoutMeta.shortLabel.toLowerCase()}!`}
            </h1>
            <p className="text-sm leading-relaxed text-[#c2d4cd]">
              {isPending
                ? `The wall owner reviews gifts before hanging them. Once approved, your ${ornamentMeta.label.toLowerCase()} will appear on "${wallTitle}".`
                : isGiftsOnly
                  ? `Friends can admire your ${ornamentMeta.label.toLowerCase()} hanging on the scene, while your note and photos stay secret for ${wall.recipient_display_name} only.`
                  : submissionResult.message ||
                    `Your ${MEMORY_YEAR} memory and ${WISH_YEAR} wish are now hanging on "${wallTitle}".`}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            {wantOwnWall ? (
              <>
                <Link
                  href="/create"
                  className={buttonClasses({
                    variant: 'primary',
                    size: 'lg',
                    fullWidth: true,
                    className: 'yw-cta-breathe',
                  })}
                >
                  <SparkIcon size={16} />
                  <span>Deco my wall now</span>
                  <ArrowRightIcon size={16} />
                </Link>
                <Link
                  href={`/w/${wall.random_slug}`}
                  className={buttonClasses({
                    variant: 'glass',
                    size: 'md',
                    fullWidth: true,
                  })}
                >
                  <GiftIcon size={16} />
                  <span>See it on {wall.recipient_display_name}&rsquo;s wall</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={`/w/${wall.random_slug}`}
                  className={buttonClasses({
                    variant: 'primary',
                    size: 'lg',
                    fullWidth: true,
                  })}
                >
                  <GiftIcon size={16} />
                  <span>See it on {wall.recipient_display_name}&rsquo;s wall</span>
                </Link>
                <Link
                  href="/create"
                  className={buttonClasses({
                    variant: 'glass',
                    size: 'md',
                    fullWidth: true,
                  })}
                >
                  <SparkIcon size={15} />
                  <span>Deco my own {MEMORY_YEAR} wall</span>
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setSubmissionResult(null);
                resetForm();
              }}
              className="text-xs font-semibold text-[#c2d4cd] underline underline-offset-4 hover:text-[#f5f8f4] pt-1"
            >
              Hang another gift
            </button>
          </div>
        </Card>
      </div>
    );
  }

  const handlePhotoFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (selected.length === 0) return;

    setPhotoError(null);

    const remainingSlots = MAX_PHOTOS_PER_CONTRIBUTION - photos.length;
    if (remainingSlots <= 0) {
      setPhotoError(
        `You can attach up to ${MAX_PHOTOS_PER_CONTRIBUTION} photos per gift.`
      );
      return;
    }

    setOptimizingPhotos(true);
    const errors: string[] = [];
    const additions: PendingPhoto[] = [];

    try {
      for (const rawFile of selected) {
        if (additions.length >= remainingSlots) {
          errors.push(
            `Only the first ${MAX_PHOTOS_PER_CONTRIBUTION} photos can be attached to one gift.`
          );
          break;
        }

        const validation = validateSelectedImageFile(rawFile);
        if (!validation.ok) {
          errors.push(validation.reason);
          continue;
        }

        const { file: preparedFile, wasOptimized } = await preparePhotoForUpload(
          rawFile,
          validation.mime
        );

        if (preparedFile.size > MAX_PHOTO_SIZE_BYTES) {
          errors.push(
            `"${rawFile.name}" (${formatFileSize(preparedFile.size)}) is still over 5 MB after optimization. Please choose a smaller photo.`
          );
          continue;
        }

        additions.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: preparedFile,
          previewUrl: URL.createObjectURL(preparedFile),
          altText: '',
          wasOptimized,
        });
      }

      // Guard Vercel's 4.5 MB total serverless request payload limit
      const existingBytes = photos.reduce((sum, p) => sum + p.file.size, 0);
      const maxTotalBytes = Math.floor(3.9 * 1024 * 1024);
      let runningBytes = existingBytes;
      const acceptedAdditions: PendingPhoto[] = [];

      for (const item of additions) {
        if (runningBytes + item.file.size > maxTotalBytes) {
          URL.revokeObjectURL(item.previewUrl);
          errors.push(
            `"${item.file.name}" would exceed the 4 MB combined upload limit across attached photos. Try a smaller image or remove one photo.`
          );
          continue;
        }
        runningBytes += item.file.size;
        acceptedAdditions.push(item);
      }

      if (acceptedAdditions.length > 0) {
        setPhotos((prev) => [...prev, ...acceptedAdditions]);
      }
      if (errors.length > 0) {
        setPhotoError(errors.join(' '));
      }
    } finally {
      setOptimizingPhotos(false);
    }
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
    setPhotoError(null);
  };

  const handleUpdatePhotoAlt = (id: string, altText: string) => {
    setPhotos((prev) =>
      prev.map((item) => (item.id === id ? { ...item, altText } : item))
    );
  };

  const validateStep1 = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    const effectiveAnonymous = wall.allow_anonymous ? isAnonymous : false;

    if (!wall.allow_anonymous && !displayName.trim()) {
      errors.display_name =
        'Please add your name (hiding your name is disabled on this wall).';
    }

    const hasContent = Boolean(
      memoryText.trim() ||
        wishText.trim() ||
        sharedPlanText.trim() ||
        openWhenText.trim()
    );
    if (!hasContent) {
      errors.memory_text = `Write at least a ${MEMORY_YEAR} memory, a ${WISH_YEAR} wish, a tiny plan, or an Open-When note.`;
    }

    if (openWhenPrompt.trim() && !openWhenText.trim()) {
      errors.open_when_text =
        'Write the note inside your Open-When envelope, or clear the prompt.';
    }

    if (openWhenRevealLocal.trim() && !openWhenText.trim()) {
      errors.open_when_text =
        'Add an Open-When message before picking an unlock date.';
    } else if (openWhenText.trim() && openWhenRevealLocal.trim()) {
      const parsedReveal = parseDatetimeLocalToIso(openWhenRevealLocal);
      if (!parsedReveal.ok) {
        errors.open_when_reveal_at = parsedReveal.error;
      }
    }

    if (!consentAccepted) {
      errors.consent_accepted =
        'Please check the visibility confirmation box before continuing.';
    }

    if (effectiveAnonymous && !wall.allow_anonymous) {
      errors.is_anonymous = 'Hiding your name is disabled on this wall.';
    }

    return errors;
  };

  const handleAdvanceToStep2 = () => {
    setSubmitError(null);
    const errs = validateStep1();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setSubmitError('Please check the highlighted fields before picking your gift.');
      return;
    }
    setFieldErrors({});
    setStep(2);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    const clientErrors = validateStep1();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setStep(1);
      setSubmitError('Please review the highlighted fields before hanging your gift.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const effectiveAnonymous = wall.allow_anonymous ? isAnonymous : false;
      let openWhenRevealIso: string | null = null;
      if (openWhenText.trim() && openWhenRevealLocal.trim()) {
        const parsedReveal = parseDatetimeLocalToIso(openWhenRevealLocal);
        if (!parsedReveal.ok) {
          setFieldErrors({ open_when_reveal_at: parsedReveal.error });
          setStep(1);
          setSubmitError('Please check the highlighted Open-When unlock date.');
          return;
        }
        openWhenRevealIso = parsedReveal.iso;
      }

      const fieldsPayload = {
        display_name: effectiveAnonymous ? null : displayName.trim() || null,
        is_anonymous: effectiveAnonymous,
        memory_text: memoryText.trim() || null,
        wish_text: wishText.trim() || null,
        shared_plan_text: sharedPlanText.trim() || null,
        open_when_prompt: openWhenText.trim()
          ? openWhenPrompt.trim() || DEFAULT_OPEN_WHEN_PROMPT
          : null,
        open_when_text: openWhenText.trim() || null,
        open_when_reveal_at: openWhenRevealIso,
        memory_month: null,
        memory_date_label: null,
        ornament_variant: ornamentVariant,
        message_font: messageFont,
        paper_style: paperStyle,
        consent_accepted: consentAccepted,
      };

      const formData = new FormData();
      formData.append('fields', JSON.stringify(fieldsPayload));
      formData.append('ornament_variant', ornamentVariant);
      formData.append('message_font', messageFont);
      formData.append('paper_style', paperStyle);

      if (wall.allow_photos && photos.length > 0) {
        const alts = photos.map((p) => p.altText.trim());
        formData.append('photoAlts', JSON.stringify(alts));
        photos.forEach((p, idx) => {
          formData.append('photos', p.file, p.file.name);
          formData.append(`photo_alt_${idx}`, p.altText.trim());
        });
      }

      const response = await fetch(
        `/api/guest/walls/${encodeURIComponent(slug)}/contributions`,
        {
          method: 'POST',
          body: formData,
        }
      );

      const result = (await response.json().catch(() => ({}))) as
        | SubmitContributionResponse
        | ApiErrorResponse;

      if (!response.ok) {
        const apiErr = result as ApiErrorResponse;
        if (apiErr.details) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(apiErr.details)) {
            if (messages && messages.length > 0) {
              mapped[key] = messages[0];
            }
          }
          setFieldErrors(mapped);
        }

        if (response.status === 413) {
          setSubmitError(
            'Your attached photos together were too large for one upload. Please remove a photo or re-select it so we can optimize its size, then try again.'
          );
        } else if (response.status === 429 && apiErr.retryAfterSeconds) {
          const mins = Math.max(1, Math.ceil(apiErr.retryAfterSeconds / 60));
          setSubmitError(
            `${apiErr.error || 'Too many gifts sent recently.'} Please wait about ${mins} ${
              mins === 1 ? 'minute' : 'minutes'
            } and try again. Your draft is saved.`
          );
        } else {
          setSubmitError(
            apiErr.error ||
              'We could not hang your gift right now. Your text and photos are preserved so you can try again.'
          );
        }
        return;
      }

      clearLocalDraft();
      setSubmissionResult(result as SubmitContributionResponse);
    } catch {
      setSubmitError(
        'A network error prevented saving your gift. Your draft is still safe — please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const memoryPromptLabel = wall.prompt_memory?.trim() || DEFAULT_MEMORY_PROMPT;
  const wishPromptLabel = wall.prompt_wish?.trim() || DEFAULT_WISH_PROMPT;
  const consentCopy = isGiftsOnly
    ? GIFTS_ONLY_CONSENT_NOTICE
    : CONTRIBUTION_CONSENT_NOTICE;

  const senderPreviewLabel =
    wall.allow_anonymous && isAnonymous
      ? 'Secret friend'
      : displayName.trim() || `A friend from ${MEMORY_YEAR}`;

  return (
    <div className="flex-1 flex flex-col min-h-[100dvh] px-4 py-4 text-[#f5f8f4]">
      {/* Top Bar: <- Back | A gift for [Recipient] | X Close + thin 3-segment gold progress bar */}
      <header className="space-y-3 pb-4">
        <div className="flex items-center justify-between gap-2">
          {step === 1 ? (
            <Link
              href={`/w/${wall.random_slug}`}
              aria-label={`Back to ${wall.recipient_display_name}'s wall`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#f5f8f4] hover:border-[#d2b579]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]"
            >
              <ArrowLeftIcon size={17} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStep(step === 3 ? 2 : 1)}
              aria-label="Previous step"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#f5f8f4] hover:border-[#d2b579]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]"
            >
              <ArrowLeftIcon size={17} />
            </button>
          )}

          <div className="text-center min-w-0">
            <p className="yw-font-display text-sm font-semibold text-[#f5f8f4] truncate">
              A gift for {wall.recipient_display_name}
            </p>
            <p className="text-[0.68rem] text-[#c2d4cd] tabular-nums">
              Step {step} of 3 &middot; No account needed
            </p>
          </div>

          <Link
            href={`/w/${wall.random_slug}`}
            aria-label="Close gift composer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#f5f8f4] hover:border-[#d2b579]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]"
          >
            <CloseIcon size={16} />
          </Link>
        </div>

        {/* Thin 3-segment warm gold progress bar */}
        <div
          className="grid grid-cols-3 gap-1.5"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-label={`Step ${step} of 3`}
        >
          {[1, 2, 3].map((segment) => (
            <span
              key={segment}
              className={[
                'h-1.5 rounded-full transition-colors duration-200',
                segment <= step ? 'bg-[#d2b579]' : 'bg-white/15',
              ].join(' ')}
            />
          ))}
        </div>
      </header>

      {draftNotice ? (
        <div className="mb-3">
          <Alert
            variant="info"
            title="Draft restored"
            onDismiss={() => setDraftNotice(null)}
            action={
              <Button type="button" variant="ghost" size="sm" onClick={resetForm}>
                Start fresh
              </Button>
            }
          >
            {draftNotice}
          </Alert>
        </div>
      ) : null}

      {submitError ? (
        <div className="mb-3">
          <Alert variant="error" title="Check your note">
            {submitError}
          </Alert>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 flex flex-col justify-between gap-5"
      >
        {step === 1 ? (
          /* STEP 1/3 — Write on the Stationery Letter Card */
          <div className="space-y-4">
            {/* Compact mini font + stationery paper swatch strip right above the letter card */}
            <div className="space-y-2">
              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                role="group"
                aria-label="Choose message font"
              >
                {MESSAGE_FONTS.map((f) => {
                  const active = messageFont === f.key;
                  return (
                    <button
                      key={f.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMessageFont(f.key)}
                      className={[
                        'shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-all',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]',
                        active
                          ? 'bg-[#d2b579] text-[#17221d] border-[#d2b579]'
                          : 'bg-white/10 text-[#f5f8f4] border-white/15 hover:border-[#d2b579]/60',
                      ].join(' ')}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                role="group"
                aria-label="Choose stationery paper"
              >
                {PAPER_STYLES.map((p) => {
                  const active = paperStyle === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPaperStyle(p.key)}
                      className={[
                        'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.72rem] font-semibold transition-all',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]',
                        active
                          ? 'border-[#d2b579] bg-[#d2b579]/20 text-[#f5f8f4]'
                          : 'border-white/15 bg-white/[0.06] text-[#c2d4cd] hover:text-white',
                      ].join(' ')}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: p.previewBg }}
                      />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Centered Stationery Letter Card */}
            <div
              className={[
                'rounded-[24px] p-5 space-y-3.5 transition-all',
                paperMeta.cssClass,
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-2 border-b border-[var(--yw-border)] pb-2.5">
                <div>
                  <p className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]">
                    Dear {wall.recipient_display_name},
                  </p>
                  <p className="text-[0.7rem] text-[var(--yw-ink-muted)]">
                    {fontMeta.label} on {paperMeta.label}
                  </p>
                </div>
                <CuteGiftCharm
                  variant={ornamentVariant}
                  size={44}
                  shining={Boolean(ornamentMeta.isShining)}
                  animated
                  className="shrink-0 -mt-1"
                />
              </div>

              <Textarea
                id="contribute-memory-text"
                name="memoryText"
                label={memoryPromptLabel}
                value={memoryText}
                onChange={(event) => setMemoryText(event.target.value)}
                maxLength={FIELD_LIMITS.memoryText}
                rows={4}
                placeholder={`Write a favorite moment from ${MEMORY_YEAR}...`}
                error={fieldErrors.memory_text}
                className={fontMeta.cssClass}
              />

              <Textarea
                id="contribute-wish-text"
                name="wishText"
                label={wishPromptLabel}
                value={wishText}
                onChange={(event) => setWishText(event.target.value)}
                maxLength={FIELD_LIMITS.wishText}
                rows={3}
                placeholder={`Share one wish for ${WISH_YEAR}...`}
                error={fieldErrors.wish_text}
                className={fontMeta.cssClass}
              />

              {!(wall.allow_anonymous && isAnonymous) ? (
                <Input
                  id="contribute-display-name"
                  name="displayName"
                  label={wall.allow_anonymous ? 'From, Your name (optional)' : 'From, Your name'}
                  required={!wall.allow_anonymous}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={FIELD_LIMITS.contributorDisplayName}
                  placeholder="Your name or nickname"
                  error={fieldErrors.display_name}
                />
              ) : (
                <p className="text-xs italic text-[var(--yw-ink-muted)]">
                  From, Secret friend
                </p>
              )}
            </div>

            {/* Below-card DecoMyTree Controls on dark-pine canvas:
                Order: 1. Add Photos (always visible) -> 2. Hide my name -> 3. Open-When Envelope & Tiny Plan */}
            <div className="rounded-[20px] border border-white/15 bg-white/[0.06] p-4 space-y-3.5 [color-scheme:dark]">
              {wall.allow_photos ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5f8f4]">
                      <PhotoIcon size={15} className="text-[#d2b579]" />
                      <span>Add Photos (up to {MAX_PHOTOS_PER_CONTRIBUTION})</span>
                    </p>
                    <span className="text-[0.68rem] text-[#c2d4cd]">
                      Optional &middot; EXIF stripped
                    </span>
                  </div>

                  {photoError ? <Alert variant="error">{photoError}</Alert> : null}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={fileInputRef}
                      id="contribute-photo-upload"
                      name="photos"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      multiple
                      onChange={(e) => void handlePhotoFilesSelected(e)}
                      className="sr-only"
                      aria-label="Choose up to 3 JPEG, PNG, or WebP photos"
                    />
                    <Button
                      type="button"
                      variant="gold"
                      size="sm"
                      leftIcon={<UploadIcon size={14} />}
                      loading={optimizingPhotos}
                      loadingText="Optimizing..."
                      disabled={
                        photos.length >= MAX_PHOTOS_PER_CONTRIBUTION ||
                        submitting ||
                        optimizingPhotos
                      }
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {photos.length === 0
                        ? 'Add photos'
                        : `Add photo (${photos.length}/${MAX_PHOTOS_PER_CONTRIBUTION})`}
                    </Button>
                    <span className="text-[0.7rem] text-[#c2d4cd]">
                      JPEG, PNG, or WebP &middot; auto-optimized
                    </span>
                  </div>

                  {photos.length > 0 ? (
                    <div className="space-y-2 pt-0.5">
                      {photos.map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="flex gap-2.5 rounded-[14px] border border-white/15 bg-black/25 p-2.5"
                        >
                          <img
                            src={photo.previewUrl}
                            alt={photo.altText || `Photo ${idx + 1} preview`}
                            className="h-16 w-16 shrink-0 rounded-[10px] object-cover border border-white/15"
                          />
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <Input
                              id={`contribute-photo-alt-${idx}`}
                              name={`photoAlt_${idx}`}
                              label={`Photo ${idx + 1} caption`}
                              value={photo.altText}
                              onChange={(e) =>
                                handleUpdatePhotoAlt(photo.id, e.target.value)
                              }
                              maxLength={FIELD_LIMITS.photoAltText}
                              placeholder="Optional photo caption"
                            />
                            <div className="flex items-center justify-between text-[0.68rem] text-[#c2d4cd]">
                              <span>
                                {formatFileSize(photo.file.size)}
                                {photo.wasOptimized ? ' · optimized' : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemovePhoto(photo.id)}
                                className="inline-flex items-center gap-1 text-[#f2b3b5] hover:underline"
                              >
                                <DeleteIcon size={12} />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className={wall.allow_photos ? 'border-t border-white/10 pt-3' : ''}>
                {wall.allow_anonymous ? (
                  <Toggle
                    label="Hide my name"
                    description={`Your tag will say "Secret" instead of your nickname.`}
                    checked={isAnonymous}
                    onChange={(checked) => {
                      setIsAnonymous(checked);
                      if (checked) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.display_name;
                          return next;
                        });
                      }
                    }}
                  />
                ) : (
                  <p className="text-xs text-[#c2d4cd]">
                    This wall asks everyone to include their name so {wall.recipient_display_name} knows who wrote each note.
                  </p>
                )}
              </div>

              {/* Expandable Open-When Envelope & Tiny Plan drawer with visible down-arrow toggle */}
              <div className="border-t border-white/10 pt-3">
                <button
                  type="button"
                  aria-expanded={showExtrasDrawer}
                  onClick={() => setShowExtrasDrawer((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 text-left py-1 text-xs font-semibold text-[#f5f8f4] hover:text-[#d2b579] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579] rounded"
                >
                  <span className="inline-flex items-center gap-2">
                    <EnvelopeIcon size={15} className="text-[#d2b579] shrink-0" />
                    <span>Open-When Envelope &amp; Tiny Plan for {WISH_YEAR}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#d2b579]/45 bg-[#d2b579]/15 text-[#f3dfb1]"
                  >
                    <ChevronDownIcon
                      size={15}
                      className={
                        showExtrasDrawer
                          ? 'rotate-180 transition-transform duration-200'
                          : 'transition-transform duration-200'
                      }
                    />
                  </span>
                </button>

                {showExtrasDrawer ? (
                  <div className="mt-3 space-y-4 border-t border-white/10 pt-3.5">
                    <div className="space-y-2.5 rounded-[16px] border border-white/15 bg-black/20 p-3">
                      <p className="text-xs font-semibold text-[#d2b579]">
                        Open-When Envelope (optional)
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {OPEN_WHEN_PROMPT_SUGGESTIONS.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => setOpenWhenPrompt(suggestion)}
                            className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[0.68rem] text-[#f5f8f4] hover:border-[#d2b579]/70"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                      <Input
                        id="contribute-open-when-prompt"
                        name="openWhenPrompt"
                        label="Envelope prompt"
                        value={openWhenPrompt}
                        onChange={(event) => setOpenWhenPrompt(event.target.value)}
                        maxLength={FIELD_LIMITS.openWhenPrompt}
                        placeholder={DEFAULT_OPEN_WHEN_PROMPT}
                        error={fieldErrors.open_when_prompt}
                      />
                      <Textarea
                        id="contribute-open-when-text"
                        name="openWhenText"
                        label="Message inside envelope"
                        value={openWhenText}
                        onChange={(event) => setOpenWhenText(event.target.value)}
                        maxLength={FIELD_LIMITS.openWhenText}
                        rows={2}
                        placeholder="Write the folded note waiting inside..."
                        error={fieldErrors.open_when_text}
                      />
                      <Input
                        id="contribute-open-when-reveal"
                        name="openWhenRevealAt"
                        label="Optional unlock date (seal until later)"
                        type="datetime-local"
                        value={openWhenRevealLocal}
                        onChange={(event) => setOpenWhenRevealLocal(event.target.value)}
                        error={fieldErrors.open_when_reveal_at}
                      />
                    </div>

                    <Textarea
                      id="contribute-shared-plan"
                      name="sharedPlanText"
                      label={`Tiny plan for ${WISH_YEAR} (${DEFAULT_PLAN_PROMPT})`}
                      value={sharedPlanText}
                      onChange={(event) => setSharedPlanText(event.target.value)}
                      maxLength={FIELD_LIMITS.sharedPlanText}
                      rows={2}
                      placeholder="One small thing we should do together in 2027..."
                      error={fieldErrors.shared_plan_text}
                    />
                  </div>
                ) : null}
              </div>

              {/* Consent Notice & Required Checkbox */}
              <div className="border-t border-white/10 pt-3 space-y-2">
                <p className="inline-flex items-start gap-2 text-[0.72rem] leading-relaxed text-[#c2d4cd]">
                  <ShieldIcon size={14} className="mt-0.5 shrink-0 text-[#d2b579]" />
                  <span>{consentCopy}</span>
                </p>

                <label className="flex items-start gap-2.5 rounded-[14px] border border-white/20 bg-black/25 p-3 cursor-pointer">
                  <input
                    id="contribute-consent-accepted"
                    name="consentAccepted"
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(event) => {
                      setConsentAccepted(event.target.checked);
                      if (event.target.checked) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.consent_accepted;
                          return next;
                        });
                      }
                    }}
                    aria-invalid={fieldErrors.consent_accepted ? true : undefined}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#d2b579]"
                  />
                  <span className="text-xs text-[#f5f8f4] leading-snug">
                    {isGiftsOnly
                      ? `I understand my charm and tag will hang on ${wall.recipient_display_name}'s wall while my note stays secret for the owner, and I have permission to share everything here.`
                      : `I understand my note will be visible to people with access to ${wall.recipient_display_name}'s wall once published, and I have permission to share everything here.`}
                  </span>
                </label>

                {fieldErrors.consent_accepted ? (
                  <p role="alert" className="text-xs font-semibold text-[#f2b3b5]">
                    Error: {fieldErrors.consent_accepted}
                  </p>
                ) : null}

                <label className="inline-flex items-center gap-2 text-[0.7rem] text-[#c2d4cd] cursor-pointer">
                  <input
                    id="contribute-save-draft"
                    name="saveDraft"
                    type="checkbox"
                    checked={saveDraftEnabled}
                    onChange={(event) => {
                      setSaveDraftEnabled(event.target.checked);
                      if (!event.target.checked) clearLocalDraft();
                    }}
                    className="h-3.5 w-3.5 rounded accent-[#d2b579]"
                  />
                  <span>Keep unsent text draft in this browser</span>
                </label>
              </div>
            </div>
          </div>
        ) : step === 2 ? (
          /* STEP 2/3 — ALL-FREE Shining Gifts & Chocolates Picker */
          <div className="space-y-4">
            {/* Large swaying preview of selected gift + 100% FREE sparkle badge */}
            <div className="rounded-[24px] border border-white/15 bg-white/[0.06] p-4 text-center space-y-2 backdrop-blur-md">
              <div className="flex justify-center">
                <div
                  style={{
                    filter: 'drop-shadow(0 12px 18px rgba(0, 0, 0, 0.36))',
                  }}
                >
                  <CuteGiftCharm
                    variant={ornamentVariant}
                    size={96}
                    shining={Boolean(ornamentMeta.isShining)}
                    selected
                    animated
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <h1 className="yw-font-display text-xl font-semibold text-[#f5f8f4]">
                  {ornamentMeta.label}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d2b579]/60 bg-[#d2b579]/20 px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-[#f3dfb1]">
                  <SparkIcon size={10} />
                  <span>100% FREE</span>
                </span>
                <span
                  className={[
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.65rem] font-semibold',
                    isFloorGiftVariant(ornamentVariant)
                      ? 'border-[#f09bb4]/60 bg-[#f09bb4]/20 text-[#ffe3ec]'
                      : 'border-white/20 bg-white/10 text-[#dcebe6]',
                  ].join(' ')}
                >
                  <GiftIcon size={10} />
                  <span>{getGiftPlacementBadge(ornamentVariant, wall.layout_key)}</span>
                </span>
              </div>

              <p className="text-xs text-[#c2d4cd] max-w-xs mx-auto leading-relaxed">
                {ornamentMeta.description}
              </p>
            </div>

            {/* 4 Horizontal Scrollable Rows of Frosted Glass Tiles (ALL 32 FREE GIFTS) */}
            <div className="space-y-4">
              {FREE_GIFT_PICKER_ROWS.map((row) => {
                const rowTitle = row.isFloorRow
                  ? getFloorGiftRowTitle(wall.layout_key)
                  : row.title;
                return (
                  <section key={row.id} aria-label={rowTitle} className="space-y-2">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <h2 className="yw-font-display text-sm font-semibold text-[#f5f8f4]">
                        {rowTitle}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#d2b579]/15 border border-[#d2b579]/40 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-[#d2b579]">
                        {row.isFloorRow ? 'UNDER SCENE · FREE' : 'FREE'}
                      </span>
                    </div>

                    <div className="flex gap-2.5 overflow-x-auto pb-2">
                      {row.keys.map((key) => {
                        const meta = getOrnamentMeta(key);
                        const selected = ornamentVariant === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={selected}
                            data-selected={selected ? 'true' : 'false'}
                            onClick={() => setOrnamentVariant(key)}
                            className="yw-glass-tile shrink-0 w-[92px] flex flex-col items-center rounded-[18px] p-2.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]"
                          >
                            <CuteGiftCharm
                              variant={key}
                              size={52}
                              shining={Boolean(meta.isShining)}
                              selected={selected}
                              animated={selected}
                            />
                            <span className="mt-1.5 text-[0.68rem] font-semibold text-[#f5f8f4] leading-tight line-clamp-2">
                              {meta.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        ) : (
          /* STEP 3/3 — Preview & Viral Loop */
          <div className="space-y-4">
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#f5f8f4] backdrop-blur-md">
                <GiftIcon size={13} className="text-[#d2b579]" />
                <span>
                  To {wall.recipient_display_name}&rsquo;s {MEMORY_YEAR}{' '}
                  {layoutMeta.shortLabel}
                </span>
              </span>
            </div>

            {/* Rendered Stationery Letter Card Preview with Pinned Shining Gift */}
            <div
              className={[
                'relative rounded-[24px] p-5 space-y-3.5 shadow-xl',
                paperMeta.cssClass,
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--yw-border)] pb-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="yw-font-display text-lg font-semibold text-[var(--yw-ink)]">
                    Dear {wall.recipient_display_name},
                  </p>
                  <p className="text-xs text-[var(--yw-ink-muted)]">
                    {ornamentMeta.label}
                  </p>
                </div>
                <div
                  className="shrink-0 -mt-2"
                  style={{
                    filter: 'drop-shadow(0 6px 10px rgba(42, 26, 36, 0.25))',
                  }}
                >
                  <CuteGiftCharm
                    variant={ornamentVariant}
                    size={62}
                    shining={Boolean(ornamentMeta.isShining)}
                    animated
                  />
                </div>
              </div>

              {memoryText.trim() ? (
                <p
                  className={[
                    'text-[var(--yw-ink)] whitespace-pre-wrap',
                    fontMeta.cssClass,
                  ].join(' ')}
                >
                  {memoryText.trim()}
                </p>
              ) : null}

              {wishText.trim() ? (
                <div className="rounded-[14px] border border-[var(--yw-border)] bg-[var(--yw-surface)]/80 px-3.5 py-2.5 space-y-0.5">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-accent)]">
                    Wish for {WISH_YEAR}
                  </p>
                  <p
                    className={[
                      'text-[var(--yw-ink)] whitespace-pre-wrap',
                      fontMeta.cssClass,
                    ].join(' ')}
                  >
                    {wishText.trim()}
                  </p>
                </div>
              ) : null}

              {sharedPlanText.trim() ? (
                <p className="text-xs text-[var(--yw-ink)]">
                  <strong className="font-semibold">Tiny Plan:</strong>{' '}
                  {sharedPlanText.trim()}
                </p>
              ) : null}

              {openWhenText.trim() ? (
                <p className="text-xs text-[var(--yw-ink)]">
                  <strong className="font-semibold">Open-When Envelope:</strong>{' '}
                  {openWhenPrompt.trim() || DEFAULT_OPEN_WHEN_PROMPT}
                </p>
              ) : null}

              {photos.length > 0 ? (
                <div className="flex gap-2 pt-1">
                  {photos.map((p, idx) => (
                    <img
                      key={p.id}
                      src={p.previewUrl}
                      alt={p.altText || `Photo ${idx + 1}`}
                      className="h-14 w-14 rounded-[10px] object-cover border border-[var(--yw-border)]"
                    />
                  ))}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--yw-border)] text-xs text-[var(--yw-ink-muted)]">
                <span className="font-semibold text-[var(--yw-ink)]">
                  From, {senderPreviewLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="font-semibold text-[var(--yw-accent)] underline underline-offset-2"
                >
                  Edit note
                </button>
              </div>
            </div>

            {/* Privacy Status Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[#f5f8f4]">
                <span>From {senderPreviewLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d2b579]/45 bg-[#d2b579]/15 px-3 py-1 text-[#f3dfb1]">
                <LockIcon size={11} />
                <span>
                  {isGiftsOnly
                    ? `Only ${wall.recipient_display_name} can read`
                    : 'Everyone with the link can read'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-semibold text-[#c2d4cd] underline underline-offset-2 hover:text-white"
              >
                Change gift
              </button>
            </div>

            {/* Viral Loop Checkbox (checked by default) */}
            <label className="flex items-start gap-3 rounded-[18px] border border-[#d2b579]/40 bg-[#d2b579]/10 p-3.5 cursor-pointer">
              <input
                id="contribute-want-own-wall"
                name="wantOwnWall"
                type="checkbox"
                checked={wantOwnWall}
                onChange={(event) => setWantOwnWall(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#d2b579]"
              />
              <span className="text-xs leading-relaxed text-[#f5f8f4]">
                Make my own {MEMORY_YEAR} wall too, so{' '}
                <strong className="font-semibold text-[#f3dfb1]">
                  {wall.recipient_display_name}
                </strong>{' '}
                can hang a gift for me!
              </span>
            </label>
          </div>
        )}

        {/* Sticky Bottom Step CTA */}
        <div className="pt-2 pb-2">
          {step === 1 ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ArrowRightIcon size={17} />}
              onClick={handleAdvanceToStep2}
            >
              Choose a free gift
            </Button>
          ) : step === 2 ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              rightIcon={<ArrowRightIcon size={17} />}
              onClick={() => setStep(3)}
            >
              Preview gift
            </Button>
          ) : (
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              loadingText="Hanging gift..."
              leftIcon={<CheckIcon size={17} />}
              rightIcon={<ArrowRightIcon size={17} />}
              className="yw-cta-breathe"
            >
              {wall.approval_mode === 'creator_approval'
                ? 'Send gift for approval'
                : 'Hang gift'}
            </Button>
          )}
        </div>
      </form>
      {/* Floating down-scroll arrow hint on Step 1 so friends notice Add Photos, Hide my name, and Open-When Envelope below */}
      {step === 1 && showScrollDownHint ? (
        <button
          type="button"
          onClick={handleScrollDown}
          aria-label="Scroll down for photos and more options"
          title="Scroll down for photos and more options"
          className="fixed bottom-5 right-4 z-[35] inline-flex items-center gap-1.5 rounded-full border border-[#d2b579]/65 bg-[#0b2522]/95 px-3 py-2 text-xs font-semibold text-[#f3dfb1] shadow-[0_10px_24px_-6px_rgba(0,0,0,0.6)] hover:bg-[#143d36] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]"
        >
          <span>More below</span>
          <ChevronDownIcon size={15} />
        </button>
      ) : null}
    </div>
  );
}
