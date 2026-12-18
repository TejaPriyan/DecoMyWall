import { z } from "zod";
import {
  handleRouteError,
  isValidUuid,
  jsonNoStore,
  notConfiguredResponse,
  parseJsonBody,
} from "@/lib/db/api-helpers";
import {
  canUserAccessSupportTicket,
  type SupportTicketRow,
} from "@/lib/support/support-request";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const dismissSchema = z.object({
  dismissed: z.boolean().optional().default(true),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ ticketId: string }> }
) {
  try {
    if (!isAdminConfigured()) {
      return notConfiguredResponse(true);
    }

    const { ticketId } = await context.params;
    if (!isValidUuid(ticketId)) {
      return jsonNoStore(
        {
          error: "Invalid support request ID.",
          code: "INVALID_TICKET_ID",
        },
        { status: 400 }
      );
    }

    const user = await getAuthenticatedUser().catch(() => null);
    if (!user) {
      return jsonNoStore(
        {
          error: "Please sign in to update notification status.",
          code: "UNAUTHORIZED",
        },
        { status: 401 }
      );
    }

    const rawBody = await parseJsonBody<Record<string, unknown>>(request);
    const parsed = dismissSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          error: "Invalid request payload.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    if (!admin) {
      return notConfiguredResponse(true);
    }

    const { data: ticket, error: fetchError } = await admin
      .from("support_requests")
      .select("id, requester_user_id, contact_email")
      .eq("id", ticketId)
      .maybeSingle();

    if (fetchError) {
      return jsonNoStore(
        {
          error: "Could not verify support request right now.",
          code: "SUPPORT_FETCH_FAILED",
        },
        { status: 500 }
      );
    }

    if (
      !ticket ||
      !canUserAccessSupportTicket(
        user,
        ticket as Pick<SupportTicketRow, "requester_user_id" | "contact_email">
      )
    ) {
      return jsonNoStore(
        {
          error: "Support request not found.",
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }

    const nextDismissedAt = parsed.data.dismissed
      ? new Date().toISOString()
      : null;

    const { error: updateError } = await admin
      .from("support_requests")
      .update({ user_dismissed_at: nextDismissedAt })
      .eq("id", ticketId);

    if (updateError) {
      return jsonNoStore(
        {
          error: "Could not update support notification.",
          code: "SUPPORT_UPDATE_FAILED",
        },
        { status: 500 }
      );
    }

    return jsonNoStore({
      ok: true,
      id: ticketId,
      dismissed: parsed.data.dismissed,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
