import {
  handleRouteError,
  isValidUuid,
  jsonNoStore,
  parseJsonBody,
  requireCreatorContext,
} from "@/lib/db/api-helpers";
import { ServiceError } from "@/lib/db/wall-service";
import type { ReportStatus } from "@/types/yearwoven";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ wallId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const reports = await auth.service.listReports(auth.user.id, wallId);
    return jsonNoStore({ reports });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireCreatorContext();
    if (!auth.ok) return auth.response;

    const { wallId } = await context.params;
    if (!isValidUuid(wallId)) {
      throw new ServiceError(404, "NOT_FOUND", "Wall not found.");
    }

    const body = await parseJsonBody<{
      report_id?: string;
      reportId?: string;
      status?: ReportStatus;
    }>(request);

    const reportId = body.report_id ?? body.reportId;
    if (!reportId || !isValidUuid(reportId)) {
      throw new ServiceError(
        400,
        "VALIDATION_ERROR",
        "Provide a valid report_id."
      );
    }

    const report = await auth.service.updateReportStatus(
      auth.user.id,
      wallId,
      reportId,
      { status: body.status as ReportStatus }
    );

    return jsonNoStore({ report });
  } catch (error) {
    return handleRouteError(error);
  }
}
