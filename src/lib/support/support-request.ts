import { z } from "zod";
import {
  sanitizePlainText,
  sanitizeSingleLineText,
} from "@/lib/security/sanitize";

export const SUPPORT_ISSUE_TYPE_VALUES = [
  "recover_wall",
  "signin_issue",
  "bug_report",
  "feedback",
] as const;

export type SupportIssueType = (typeof SUPPORT_ISSUE_TYPE_VALUES)[number];

export interface SupportIssueOption {
  value: SupportIssueType;
  label: string;
  shortLabel: string;
  description: string;
  requiresWallLink: boolean;
  emailHint: string;
  messagePlaceholder: string;
}

export const SUPPORT_ISSUE_OPTIONS: readonly SupportIssueOption[] = [
  {
    value: "recover_wall",
    label: "Recover Guest Wall",
    shortLabel: "Recover Wall",
    description:
      "Created a wall in Guest mode and cannot unwrap secret notes anymore.",
    requiresWallLink: true,
    emailHint:
      "Enter the Google or Email address you want your wall linked to (sign in with it once on /auth first).",
    messagePlaceholder:
      "Optional: Share your wall name or roughly when you created it so we can link it quickly.",
  },
  {
    value: "signin_issue",
    label: "Sign-in Issue",
    shortLabel: "Sign-in",
    description:
      "Trouble signing in with Google, Email, or inside Instagram/WhatsApp.",
    requiresWallLink: false,
    emailHint: "Enter the email address you used to sign in.",
    messagePlaceholder:
      "Tell us what happened (for example: browser name, Instagram/WhatsApp in-app browser, or any error text).",
  },
  {
    value: "bug_report",
    label: "Bug / Photo Issue",
    shortLabel: "Bug / Photo",
    description:
      "A photo upload, link share, or wall display did not work as expected.",
    requiresWallLink: false,
    emailHint: "Enter your email so we can follow up once fixed.",
    messagePlaceholder:
      "Describe what you tried to do and what went wrong.",
  },
  {
    value: "feedback",
    label: "Complaint / Feedback",
    shortLabel: "Complaint",
    description:
      "Report a concern, unwanted note, or share a suggestion for Deco My Wall.",
    requiresWallLink: false,
    emailHint: "Enter your email so we can reply if needed.",
    messagePlaceholder:
      "Share your complaint, safety concern, or suggestion here.",
  },
] as const;

export const DEFAULT_RECOVER_WALL_MESSAGE =
  "Please link my Guest wall to this email account so I can read my secret notes.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WALL_PATH_SLUG_RE = /\/w\/([A-Za-z0-9_-]{6,120})(?:\/|\?|#|$)/i;
const RELATIVE_WALL_SLUG_RE = /^w\/([A-Za-z0-9_-]{6,120})(?:\/|\?|#|$)/i;
const BARE_SLUG_RE = /^[A-Za-z0-9_-]{6,120}$/;

export function isSupportIssueType(value: string | null | undefined): value is SupportIssueType {
  if (!value) return false;
  return (SUPPORT_ISSUE_TYPE_VALUES as readonly string[]).includes(value);
}

/**
 * Extracts a wall slug and clean reference URL from a full wall URL, relative path,
 * or bare wall slug. Returns nulls when empty.
 */
export function extractWallSlugFromInput(raw: string | null | undefined): {
  wall_slug: string | null;
  wall_url: string | null;
} {
  const cleaned = sanitizeSingleLineText(raw, 320);
  if (!cleaned) {
    return { wall_slug: null, wall_url: null };
  }

  const pathMatch = cleaned.match(WALL_PATH_SLUG_RE);
  if (pathMatch?.[1]) {
    return {
      wall_slug: pathMatch[1].slice(0, 120),
      wall_url: cleaned,
    };
  }

  const relativeMatch = cleaned.match(RELATIVE_WALL_SLUG_RE);
  if (relativeMatch?.[1]) {
    const slug = relativeMatch[1].slice(0, 120);
    return {
      wall_slug: slug,
      wall_url: `/w/${slug}`,
    };
  }

  if (BARE_SLUG_RE.test(cleaned)) {
    return {
      wall_slug: cleaned.slice(0, 120),
      wall_url: `/w/${cleaned.slice(0, 120)}`,
    };
  }

  return {
    wall_slug: null,
    wall_url: cleaned,
  };
}

export const createSupportRequestSchema = z
  .object({
    issue_type: z.enum(SUPPORT_ISSUE_TYPE_VALUES),
    contact_email: z
      .string()
      .transform((value) => (sanitizeSingleLineText(value, 160) ?? "").toLowerCase())
      .refine((value) => value.length >= 3 && value.length <= 160 && EMAIL_RE.test(value), {
        message: "Please enter a valid email address.",
      }),
    wall_input: z.union([z.string(), z.null(), z.undefined()]).optional(),
    message: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((value) => sanitizePlainText(value, 1500)),
  })
  .superRefine((data, ctx) => {
    const extracted = extractWallSlugFromInput(data.wall_input);

    if (data.issue_type === "recover_wall" && !extracted.wall_slug && !extracted.wall_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["wall_input"],
        message:
          "Please paste your wall link (for example https://decomywall.mylittlepet.in/w/...) so we can locate your wall.",
      });
    }

    if (data.issue_type !== "recover_wall") {
      if (!data.message || data.message.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["message"],
          message: "Please describe the issue or feedback in at least a few words.",
        });
      }
    }
  })
  .transform((data) => {
    const extracted = extractWallSlugFromInput(data.wall_input);
    const resolvedMessage =
      data.message && data.message.length > 0
        ? data.message
        : DEFAULT_RECOVER_WALL_MESSAGE;

    return {
      issue_type: data.issue_type,
      contact_email: data.contact_email,
      wall_slug: extracted.wall_slug,
      wall_url: extracted.wall_url,
      message: resolvedMessage,
    };
  });

export type ValidatedSupportRequest = z.infer<typeof createSupportRequestSchema>;
