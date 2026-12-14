import { cookies } from "next/headers";
import {
  getConfiguredWallService,
  handleRouteError,
  jsonNoStore,
  parseJsonBody,
} from "@/lib/db/api-helpers";
import {
  ServiceError,
  type UploadedFileInput,
} from "@/lib/db/wall-service";
import {
  ImageValidationError,
  MAX_IMAGE_BYTES,
  validateImageBatchCount,
} from "@/lib/media/process-image";
import { getClientIp } from "@/lib/security/rate-limit";
import { getPinCookieName } from "@/lib/security/tokens";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type {
  ContributionType,
  GuestContributionInput,
  MessageFontKey,
  OrnamentVariant,
  PaperStyleKey,
} from "@/types/yearwoven";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface RouteContext {
  params: Promise<{ slug: string }>;
}

function parseOptionalBoolean(value: FormDataEntryValue | null): boolean | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "on") {
    return true;
  }
  if (normalized === "false" || normalized === "0" || normalized === "off") {
    return false;
  }
  return undefined;
}

function parseOptionalString(value: FormDataEntryValue | null): string | null | undefined {
  if (value === null) return undefined;
  if (typeof value !== "string") return undefined;
  return value;
}

function parseOptionalMonth(value: FormDataEntryValue | null): number | null | undefined {
  if (value === null || typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isInteger(num)) {
    throw new ServiceError(
      400,
      "VALIDATION_ERROR",
      "Memory month must be a number between 1 and 12."
    );
  }
  return num;
}

function extractPhotoAlts(formData: FormData, fileCount: number): string[] {
  const altEntries = formData.getAll("photoAlts");

  if (altEntries.length === 1 && typeof altEntries[0] === "string") {
    const raw = altEntries[0].trim();
    if (raw.startsWith("[")) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((v) => (typeof v === "string" ? v : ""));
        }
      } catch {
        // Fall through to treating single entry as alt text for the first photo.
      }
    }
    return [altEntries[0]];
  }

  if (altEntries.length > 0) {
    return altEntries.map((v) => (typeof v === "string" ? v : ""));
  }

  const indexed: string[] = [];
  for (let i = 0; i < fileCount; i += 1) {
    const val = formData.get(`photo_alt_${i}`);
    indexed.push(typeof val === "string" ? val : "");
  }
  return indexed;
}

async function parseContributionRequest(request: Request): Promise<{
  input: GuestContributionInput;
  files: UploadedFileInput[];
}> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  if (contentType.includes("application/json")) {
    const body = await parseJsonBody<GuestContributionInput>(request);
    return { input: body, files: [] };
  }

  if (!contentType.includes("multipart/form-data")) {
    throw new ServiceError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Expected multipart/form-data or application/json."
    );
  }

  const formData = await request.formData();

  let baseFields: Partial<GuestContributionInput> = {};
  const jsonField = formData.get("fields") ?? formData.get("payload");
  if (typeof jsonField === "string" && jsonField.trim().length > 0) {
    try {
      baseFields = JSON.parse(jsonField) as Partial<GuestContributionInput>;
    } catch {
      throw new ServiceError(
        400,
        "INVALID_JSON",
        "Form field payload is not valid JSON."
      );
    }
  }

  const displayName = parseOptionalString(formData.get("display_name"));
  const isAnonymous = parseOptionalBoolean(formData.get("is_anonymous"));
  const contributionType = parseOptionalString(
    formData.get("contribution_type")
  );
  const memoryText = parseOptionalString(formData.get("memory_text"));
  const wishText = parseOptionalString(formData.get("wish_text"));
  const sharedPlanText = parseOptionalString(formData.get("shared_plan_text"));
  const openWhenPrompt = parseOptionalString(formData.get("open_when_prompt"));
  const openWhenText = parseOptionalString(formData.get("open_when_text"));
  const openWhenRevealAt = parseOptionalString(
    formData.get("open_when_reveal_at")
  );
  const memoryMonth = parseOptionalMonth(formData.get("memory_month"));
  const memoryDateLabel = parseOptionalString(
    formData.get("memory_date_label")
  );
  const ornamentVariant = parseOptionalString(
    formData.get("ornament_variant")
  )?.trim() || undefined;
  const messageFont = parseOptionalString(
    formData.get("message_font")
  )?.trim() || undefined;
  const paperStyle = parseOptionalString(
    formData.get("paper_style")
  )?.trim() || undefined;
  const consentAccepted = parseOptionalBoolean(
    formData.get("consent_accepted")
  );
  const turnstileToken = parseOptionalString(formData.get("turnstile_token"));

  const input: GuestContributionInput = {
    display_name: displayName ?? baseFields.display_name,
    is_anonymous: isAnonymous ?? baseFields.is_anonymous ?? false,
    contribution_type: (contributionType?.trim() ||
      baseFields.contribution_type) as ContributionType | undefined,
    memory_text: memoryText ?? baseFields.memory_text,
    wish_text: wishText ?? baseFields.wish_text,
    shared_plan_text: sharedPlanText ?? baseFields.shared_plan_text,
    open_when_prompt: openWhenPrompt ?? baseFields.open_when_prompt,
    open_when_text: openWhenText ?? baseFields.open_when_text,
    open_when_reveal_at: openWhenRevealAt ?? baseFields.open_when_reveal_at,
    memory_month:
      memoryMonth !== undefined ? memoryMonth : baseFields.memory_month,
    memory_date_label: memoryDateLabel ?? baseFields.memory_date_label,
    ornament_variant: (ornamentVariant ??
      baseFields.ornament_variant) as OrnamentVariant | undefined,
    message_font: (messageFont ??
      baseFields.message_font) as MessageFontKey | undefined,
    paper_style: (paperStyle ??
      baseFields.paper_style) as PaperStyleKey | undefined,
    consent_accepted: consentAccepted ?? baseFields.consent_accepted ?? false,
    turnstile_token: turnstileToken ?? baseFields.turnstile_token ?? null,
  };

  const rawEntries = [
    ...formData.getAll("photos"),
    ...formData.getAll("photo"),
    ...formData.getAll("files"),
  ];
  const fileObjects = rawEntries.filter(
    (entry): entry is File => entry instanceof File
  );

  validateImageBatchCount(fileObjects.length);

  const alts = extractPhotoAlts(formData, fileObjects.length);
  const files: UploadedFileInput[] = [];

  for (let idx = 0; idx < fileObjects.length; idx += 1) {
    const file = fileObjects[idx];
    if (file.size > MAX_IMAGE_BYTES) {
      throw new ImageValidationError(
        "FILE_TOO_LARGE",
        "Each photo must be 5 MB or smaller."
      );
    }
    const arrayBuffer = await file.arrayBuffer();
    files.push({
      buffer: Buffer.from(arrayBuffer),
      declaredMime: file.type,
      filename: file.name,
      altText: alts[idx] ?? "",
    });
  }

  return { input, files };
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const svc = getConfiguredWallService();
    if (!svc.ok) return svc.response;

    const { slug } = await context.params;
    const clientIp = getClientIp(request);
    const trimmedSlug = slug.trim();
    const { input, files } = await parseContributionRequest(request);

    const turnstile = await verifyTurnstileToken(
      input.turnstile_token,
      clientIp
    );
    if (turnstile.active && !turnstile.success) {
      throw new ServiceError(
        400,
        "TURNSTILE_FAILED",
        turnstile.reason ?? "Human verification failed. Please try again."
      );
    }

    const [cookieStore, user] = await Promise.all([
      cookies(),
      getAuthenticatedUser().catch(() => null),
    ]);
    const pinCookieValue =
      cookieStore.get(getPinCookieName(trimmedSlug))?.value ?? null;

    const result = await svc.service.submitGuestContribution(trimmedSlug, input, {
      files,
      viewerUserId: user?.id ?? null,
      pinCookieValue,
      clientIp,
    });

    return jsonNoStore(result, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
