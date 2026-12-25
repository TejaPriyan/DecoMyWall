import { z } from "zod";
import {
  DEFAULT_OPEN_WHEN_PROMPT,
  FIELD_LIMITS,
  MAX_BATCH_WALLS,
  MEMORY_YEAR,
} from "@/config/brand";
import type {
  ApprovalMode,
  ContributionType,
  CoverKey,
  InviteRole,
  LayoutKey,
  MessageFontKey,
  ModerationStatus,
  OrnamentVariant,
  PaperStyleKey,
  ReportReason,
  ReportStatus,
  ThemeKey,
  TopperKey,
  VisibilityMode,
  WallStatus,
} from "@/types/yearwoven";

const SCRIPT_OR_STYLE_BLOCK_RE =
  /<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>/g;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
const JAVASCRIPT_PROTOCOL_RE = /\bjavascript\s*:/gi;

/**
 * Strips script/style blocks, HTML tags, dangerous URI prefixes, and ASCII/bidi control
 * characters from untrusted user text. Always returns safe plain text.
 */
export function stripHtmlAndControlChars(input: string): string {
  return input
    .replace(SCRIPT_OR_STYLE_BLOCK_RE, " ")
    .replace(HTML_TAG_RE, "")
    .replace(JAVASCRIPT_PROTOCOL_RE, "")
    .replace(CONTROL_CHARS_RE, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

export function sanitizePlainText(
  input: string | null | undefined,
  maxLength?: number
): string | null {
  if (typeof input !== "string") {
    return null;
  }
  const cleaned = stripHtmlAndControlChars(input);
  if (!cleaned) {
    return null;
  }
  if (typeof maxLength === "number" && cleaned.length > maxLength) {
    return cleaned.slice(0, maxLength).trim() || null;
  }
  return cleaned;
}

export function sanitizeSingleLineText(
  input: string | null | undefined,
  maxLength?: number
): string | null {
  const cleaned = sanitizePlainText(input);
  if (!cleaned) {
    return null;
  }
  const collapsed = cleaned.replace(/[\t\n]+/g, " ").replace(/ {2,}/g, " ").trim();
  if (!collapsed) {
    return null;
  }
  if (typeof maxLength === "number" && collapsed.length > maxLength) {
    return collapsed.slice(0, maxLength).trim() || null;
  }
  return collapsed;
}

const themeKeySchema = z.enum([
  "warm-paper",
  "midnight-lantern",
  "botanical-pine",
  "coral-dusk",
  "lavender-twilight",
] satisfies [ThemeKey, ...ThemeKey[]]);

const layoutKeySchema = z.enum([
  "memory_wall",
  "wish_tree",
  "constellation",
] satisfies [LayoutKey, ...LayoutKey[]]);

const coverKeySchema = z.enum([
  "woven-ribbon",
  "lantern-garland",
  "night-constellation",
  "pressed-leaves",
] satisfies [CoverKey, ...CoverKey[]]);

const topperKeySchema = z.enum([
  "star",
  "ribbon-bow",
  "crescent",
  "crown",
  "sparkle-heart",
  "snow-globe",
] satisfies [TopperKey, ...TopperKey[]]);

const messageFontSchema = z.enum([
  "handwritten",
  "rounded",
  "diary",
  "storybook",
  "neat",
] satisfies [MessageFontKey, ...MessageFontKey[]]);

const paperStyleSchema = z.enum([
  "cream-lined",
  "strawberry-polka",
  "mint-grid",
  "starry-night",
  "peach-gingham",
] satisfies [PaperStyleKey, ...PaperStyleKey[]]);

const ornamentVariantSchema = z.enum([
  "crystal-bunny",
  "sparkle-bear",
  "golden-heart",
  "shooting-star",
  "fairy-jar",
  "velvet-choco-box",
  "strawberry-choco",
  "truffle-box",
  "matcha-choco",
  "chocolate-bonbon",
  "strawberry-cupcake",
  "hot-cocoa",
  "caramel-macaron",
  "candy-lollipop",
  "ribbon-gift-box",
  "crimson-gift-box",
  "emerald-gift-box",
  "blush-gift-box",
  "starlight-gift-box",
  "honey-gift-box",
  "lavender-gift-box",
  "plush-teddy",
  "snowglobe",
  "knitted-mitten",
  "love-letter",
  "mini-polaroid",
  "lantern",
  "crescent",
  "folded-note",
  "star-charm",
  "botanical-leaf",
  "woven-medallion",
] satisfies [OrnamentVariant, ...OrnamentVariant[]]);

const visibilityModeSchema = z.enum([
  "gifts_only",
  "link_can_view",
  "creator_only",
  "recipient_reveal",
] satisfies [VisibilityMode, ...VisibilityMode[]]);

const approvalModeSchema = z.enum([
  "immediate",
  "creator_approval",
] satisfies [ApprovalMode, ...ApprovalMode[]]);

const wallStatusSchema = z.enum([
  "active",
  "closed",
  "archived",
] satisfies [WallStatus, ...WallStatus[]]);

const contributionTypeSchema = z.enum([
  "memory",
  "wish",
  "both",
  "open_when",
  "plan",
] satisfies [ContributionType, ...ContributionType[]]);

const moderationStatusSchema = z.enum([
  "published",
  "pending",
  "hidden",
  "removed",
] satisfies [ModerationStatus, ...ModerationStatus[]]);

const inviteRoleSchema = z.enum([
  "contributor",
  "recipient_reveal",
] satisfies [InviteRole, ...InviteRole[]]);

const reportReasonSchema = z.enum([
  "spam",
  "inappropriate",
  "privacy",
  "harassment",
  "other",
] satisfies [ReportReason, ...ReportReason[]]);

const reportStatusSchema = z.enum([
  "open",
  "reviewed",
  "dismissed",
  "actioned",
] satisfies [ReportStatus, ...ReportStatus[]]);

const optionalIsoDateSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  })
  .refine(
    (value) => {
      if (value === undefined || value === null) return true;
      const ms = Date.parse(value);
      return Number.isFinite(ms);
    },
    { message: "Date must be a valid ISO-8601 timestamp." }
  )
  .transform((value) => {
    if (value === undefined || value === null) return value;
    return new Date(value).toISOString();
  });

const optionalPinSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .optional()
  .transform((value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  })
  .refine(
    (value) => {
      if (value === undefined || value === null) return true;
      return (
        value.length >= FIELD_LIMITS.pinMin &&
        value.length <= FIELD_LIMITS.pinMax
      );
    },
    {
      message: `PIN must be between ${FIELD_LIMITS.pinMin} and ${FIELD_LIMITS.pinMax} characters.`,
    }
  );

function singleLineOptional(maxLength: number) {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined;
      return sanitizeSingleLineText(value);
    })
    .refine(
      (value) => value === undefined || value === null || value.length <= maxLength,
      { message: `Must be ${maxLength} characters or fewer.` }
    );
}

function multiLineOptional(maxLength: number) {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined;
      return sanitizePlainText(value);
    })
    .refine(
      (value) => value === undefined || value === null || value.length <= maxLength,
      { message: `Must be ${maxLength} characters or fewer.` }
    );
}

export const createWallSchema = z.object({
  recipient_display_name: z
    .string()
    .transform((v) => sanitizeSingleLineText(v) ?? "")
    .refine((v) => v.length >= 1, {
      message: "Recipient name is required.",
    })
    .refine((v) => v.length <= FIELD_LIMITS.recipientDisplayName, {
      message: `Recipient name must be ${FIELD_LIMITS.recipientDisplayName} characters or fewer.`,
    }),
  title: singleLineOptional(FIELD_LIMITS.wallTitle),
  relationship_note: multiLineOptional(FIELD_LIMITS.relationshipNote),
  campaign_year: z
    .number()
    .int()
    .min(2000)
    .max(2100)
    .optional()
    .default(MEMORY_YEAR),
  theme_key: themeKeySchema.optional().default("warm-paper"),
  layout_key: layoutKeySchema.optional().default("memory_wall"),
  cover_key: coverKeySchema.optional().default("woven-ribbon"),
  topper_key: topperKeySchema.optional().default("star"),
  prompt_memory: singleLineOptional(FIELD_LIMITS.prompt),
  prompt_wish: singleLineOptional(FIELD_LIMITS.prompt),
  visibility_mode: visibilityModeSchema.optional().default("gifts_only"),
  approval_mode: approvalModeSchema.optional().default("immediate"),
  allow_photos: z.boolean().optional().default(true),
  allow_anonymous: z.boolean().optional().default(true),
  hide_sender_names_from_visitors: z.boolean().optional().default(false),
  pin: optionalPinSchema,
  reveal_at: optionalIsoDateSchema,
  submissions_close_at: optionalIsoDateSchema,
});

export const batchCreateWallsSchema = z.object({
  walls: z
    .array(createWallSchema)
    .min(1, "Provide at least one wall to create.")
    .max(
      MAX_BATCH_WALLS,
      `You can create at most ${MAX_BATCH_WALLS} walls in a single gift set batch.`
    ),
});

export const createWallsPayloadSchema = z.union([
  batchCreateWallsSchema,
  createWallSchema.transform((single) => ({ walls: [single] })),
]);

export const updateWallSchema = z
  .object({
    recipient_display_name: z
      .string()
      .transform((v) => sanitizeSingleLineText(v) ?? "")
      .refine((v) => v.length >= 1, {
        message: "Recipient name cannot be empty.",
      })
      .refine((v) => v.length <= FIELD_LIMITS.recipientDisplayName, {
        message: `Recipient name must be ${FIELD_LIMITS.recipientDisplayName} characters or fewer.`,
      })
      .optional(),
    title: singleLineOptional(FIELD_LIMITS.wallTitle),
    relationship_note: multiLineOptional(FIELD_LIMITS.relationshipNote),
    theme_key: themeKeySchema.optional(),
    layout_key: layoutKeySchema.optional(),
    cover_key: coverKeySchema.optional(),
    topper_key: topperKeySchema.optional(),
    prompt_memory: singleLineOptional(FIELD_LIMITS.prompt),
    prompt_wish: singleLineOptional(FIELD_LIMITS.prompt),
    visibility_mode: visibilityModeSchema.optional(),
    approval_mode: approvalModeSchema.optional(),
    allow_photos: z.boolean().optional(),
    allow_anonymous: z.boolean().optional(),
    hide_sender_names_from_visitors: z.boolean().optional(),
    pin: optionalPinSchema,
    clear_pin: z.boolean().optional(),
    reveal_at: optionalIsoDateSchema,
    submissions_close_at: optionalIsoDateSchema,
    status: wallStatusSchema.optional(),
    regenerate_slug: z.boolean().optional(),
  })
  .strict();

export const guestContributionSchema = z
  .object({
    display_name: singleLineOptional(FIELD_LIMITS.contributorDisplayName),
    is_anonymous: z.boolean().optional().default(false),
    contribution_type: contributionTypeSchema.optional(),
    memory_text: multiLineOptional(FIELD_LIMITS.memoryText),
    wish_text: multiLineOptional(FIELD_LIMITS.wishText),
    shared_plan_text: multiLineOptional(FIELD_LIMITS.sharedPlanText),
    open_when_prompt: singleLineOptional(FIELD_LIMITS.openWhenPrompt),
    open_when_text: multiLineOptional(FIELD_LIMITS.openWhenText),
    open_when_reveal_at: optionalIsoDateSchema,
    memory_month: z
      .union([z.number().int().min(1).max(12), z.null(), z.undefined()])
      .optional(),
    memory_date_label: singleLineOptional(FIELD_LIMITS.memoryDateLabel),
    ornament_variant: ornamentVariantSchema.optional().default("ribbon-gift-box"),
    message_font: messageFontSchema.optional().default("handwritten"),
    paper_style: paperStyleSchema.optional().default("cream-lined"),
    consent_accepted: z.boolean().refine((v) => v === true, {
      message:
        "You must acknowledge the wall visibility notice before posting.",
    }),
    turnstile_token: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const hasMemory = Boolean(data.memory_text);
    const hasWish = Boolean(data.wish_text);
    const hasPlan = Boolean(data.shared_plan_text);
    const hasOpenWhen = Boolean(data.open_when_text);

    if (!hasMemory && !hasWish && !hasPlan && !hasOpenWhen) {
      ctx.addIssue({
        code: "custom",
        path: ["memory_text"],
        message:
          "Please share at least a 2026 memory, a 2027 wish, a tiny plan, or an Open-When note.",
      });
    }
  })
  .transform((data) => {
    const hasMemory = Boolean(data.memory_text);
    const hasWish = Boolean(data.wish_text);
    const hasPlan = Boolean(data.shared_plan_text);
    const hasOpenWhen = Boolean(data.open_when_text);

    let inferredType: ContributionType = data.contribution_type ?? "both";
    if (!data.contribution_type) {
      if (hasOpenWhen && !hasMemory && !hasWish) {
        inferredType = "open_when";
      } else if (hasPlan && !hasMemory && !hasWish) {
        inferredType = "plan";
      } else if (hasMemory && hasWish) {
        inferredType = "both";
      } else if (hasMemory) {
        inferredType = "memory";
      } else if (hasWish) {
        inferredType = "wish";
      } else {
        inferredType = "both";
      }
    }

    const openWhenPrompt = hasOpenWhen
      ? data.open_when_prompt ?? DEFAULT_OPEN_WHEN_PROMPT
      : null;

    return {
      ...data,
      contribution_type: inferredType,
      display_name: data.is_anonymous ? null : data.display_name ?? null,
      memory_text: data.memory_text ?? null,
      wish_text: data.wish_text ?? null,
      shared_plan_text: data.shared_plan_text ?? null,
      open_when_prompt: openWhenPrompt,
      open_when_text: data.open_when_text ?? null,
      open_when_reveal_at: hasOpenWhen ? data.open_when_reveal_at ?? null : null,
      memory_month: data.memory_month ?? null,
      memory_date_label: data.memory_date_label ?? null,
    };
  });

export const verifyPinSchema = z.object({
  pin: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length >= 1 && v.length <= 32, {
      message: "Please enter the wall PIN.",
    }),
});

export const createReportSchema = z.object({
  contribution_id: z.string().uuid("Invalid contribution ID."),
  reason: reportReasonSchema,
  details: multiLineOptional(FIELD_LIMITS.reportDetails),
});

export const updateContributionModerationSchema = z
  .object({
    moderation_status: moderationStatusSchema.optional(),
    open_when_reveal_at: optionalIsoDateSchema,
    scheduled_reveal_at: optionalIsoDateSchema,
    is_anonymous: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.moderation_status !== undefined ||
      v.open_when_reveal_at !== undefined ||
      v.scheduled_reveal_at !== undefined ||
      v.is_anonymous !== undefined,
    {
      message: "Provide at least one moderation field to update.",
    }
  );

export const updateReportStatusSchema = z.object({
  status: reportStatusSchema,
});

export const createInviteSchema = z.object({
  role: inviteRoleSchema.optional().default("recipient_reveal"),
  expires_at: optionalIsoDateSchema,
  revoke_existing: z.boolean().optional().default(true),
});

export const photoAltTextSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => sanitizeSingleLineText(value, FIELD_LIMITS.photoAltText) ?? "");

export function formatZodErrors(error: z.ZodError): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!details[key]) {
      details[key] = [];
    }
    details[key].push(issue.message);
  }
  return details;
}
