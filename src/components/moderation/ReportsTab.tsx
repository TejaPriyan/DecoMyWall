'use client';

import * as React from 'react';
import {
  CheckIcon,
  DeleteIcon,
  EyeOffIcon,
  FlagIcon,
  RefreshIcon,
} from '@/components/artwork';
import { Alert, Badge, Button, Card, EmptyState, Modal } from '@/components/ui';
import { formatDisplayDateTime } from '@/components/wall/wall-utils';
import { REPORT_REASONS } from '@/config/brand';
import type {
  ApiErrorResponse,
  ReportStatus,
  ReportWithContribution,
} from '@/types/yearwoven';

export interface ReportsTabProps {
  wallId: string;
  reports: ReportWithContribution[];
  onChanged: () => Promise<void>;
}

function getReasonLabel(reason: string): string {
  return REPORT_REASONS.find((r) => r.value === reason)?.label ?? reason;
}

function getReportBadgeVariant(
  status: ReportStatus
): 'pending' | 'published' | 'hidden' | 'accent' {
  switch (status) {
    case 'open':
      return 'pending';
    case 'actioned':
      return 'published';
    case 'dismissed':
      return 'hidden';
    case 'reviewed':
    default:
      return 'accent';
  }
}

export function ReportsTab({ wallId, reports, onChanged }: ReportsTabProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [deletingReport, setDeletingReport] =
    React.useState<ReportWithContribution | null>(null);

  const updateReportStatus = async (
    reportId: string,
    status: ReportStatus,
    successMsg: string
  ) => {
    setBusyId(reportId);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(
        `/api/walls/${encodeURIComponent(wallId)}/reports`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ report_id: reportId, status }),
        }
      );
      const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
      if (!response.ok) {
        setError(data.error || 'Could not update report status.');
        return;
      }

      setFeedback(successMsg);
      await onChanged();
    } catch {
      setError('A network error occurred while updating the report.');
    } finally {
      setBusyId(null);
    }
  };

  const handleHideAndAction = async (report: ReportWithContribution) => {
    setBusyId(report.id);
    setError(null);
    setFeedback(null);

    try {
      const hideRes = await fetch(
        `/api/walls/${encodeURIComponent(wallId)}/contributions/${encodeURIComponent(
          report.contribution_id
        )}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moderation_status: 'hidden' }),
        }
      );
      const hideData = (await hideRes.json().catch(() => ({}))) as ApiErrorResponse;
      if (!hideRes.ok) {
        setError(hideData.error || 'Could not hide the reported contribution.');
        return;
      }

      const reportRes = await fetch(
        `/api/walls/${encodeURIComponent(wallId)}/reports`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ report_id: report.id, status: 'actioned' }),
        }
      );
      if (!reportRes.ok) {
        const repErr = (await reportRes.json().catch(() => ({}))) as ApiErrorResponse;
        setError(
          repErr.error ||
            'Contribution was hidden, but updating the report status failed.'
        );
        await onChanged();
        return;
      }

      setFeedback('Contribution hidden from public views and report marked actioned.');
      await onChanged();
    } catch {
      setError('A network error occurred while taking action on this report.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteReportedContribution = async () => {
    if (!deletingReport) return;
    setBusyId(deletingReport.id);
    setError(null);
    setFeedback(null);

    try {
      const delRes = await fetch(
        `/api/walls/${encodeURIComponent(wallId)}/contributions/${encodeURIComponent(
          deletingReport.contribution_id
        )}`,
        { method: 'DELETE' }
      );
      const delData = (await delRes.json().catch(() => ({}))) as ApiErrorResponse;
      if (!delRes.ok) {
        setError(delData.error || 'Could not delete the reported contribution.');
        return;
      }

      setDeletingReport(null);
      setFeedback('Reported contribution and its photos were permanently deleted.');
      await onChanged();
    } catch {
      setError('A network error occurred while deleting the contribution.');
    } finally {
      setBusyId(null);
    }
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

      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-[var(--yw-ink-muted)]">
          Guest reports arrive here so you can dismiss misunderstandings or hide and remove unwelcome notes.
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          leftIcon={<RefreshIcon size={14} />}
          onClick={() => void onChanged()}
        >
          Refresh
        </Button>
      </div>

      {reports.length === 0 ? (
        <EmptyState
          icon={<FlagIcon size={22} />}
          eyebrow="Reports Queue"
          title="No reports on this wall"
          description="If a visitor flags a note or photo, it will appear here with quick actions to dismiss, hide, or delete."
        />
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const isBusy = busyId === report.id;
            return (
              <Card key={report.id} variant="default" padding="md" className="space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={getReportBadgeVariant(report.status)}>
                        {report.status}
                      </Badge>
                      <span className="text-sm font-semibold text-[var(--yw-ink)]">
                        {getReasonLabel(report.reason)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--yw-ink-muted)]">
                      Reported on {formatDisplayDateTime(report.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {report.status === 'open' ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        leftIcon={<CheckIcon size={14} />}
                        onClick={() =>
                          updateReportStatus(
                            report.id,
                            'dismissed',
                            'Report dismissed.'
                          )
                        }
                      >
                        Dismiss
                      </Button>
                    ) : null}

                    {report.contribution_status !== 'hidden' ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        leftIcon={<EyeOffIcon size={14} />}
                        onClick={() => void handleHideAndAction(report)}
                      >
                        Hide note
                      </Button>
                    ) : null}

                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={isBusy}
                      leftIcon={<DeleteIcon size={14} />}
                      onClick={() => setDeletingReport(report)}
                    >
                      Delete note
                    </Button>
                  </div>
                </div>

                {report.details ? (
                  <div className="rounded-[var(--yw-radius-sm)] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-3 text-sm text-[var(--yw-ink)]">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[var(--yw-ink-muted)] mb-1">
                      Reporter details
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed">{report.details}</p>
                  </div>
                ) : null}

                <div className="rounded-[var(--yw-radius-sm)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-3 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--yw-ink)]">
                      Reported note by {report.contribution_display_name || 'Anonymous'}
                    </span>
                    {report.contribution_status ? (
                      <Badge variant="neutral" showDefaultIcon={false}>
                        Note status: {report.contribution_status}
                      </Badge>
                    ) : null}
                  </div>
                  {report.contribution_excerpt ? (
                    <p className="text-[var(--yw-ink-muted)] leading-relaxed">
                      &ldquo;{report.contribution_excerpt}&rdquo;
                    </p>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(deletingReport)}
        onClose={() => setDeletingReport(null)}
        title="Delete reported contribution?"
        description="Deleting removes the contribution, its attached photos from storage, and its associated report records."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeletingReport(null)}
              disabled={Boolean(busyId)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={Boolean(busyId)}
              loadingText="Deleting..."
              onClick={handleDeleteReportedContribution}
            >
              Delete contribution
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--yw-ink-muted)]">
          This action is permanent. If you only want to remove it from guest view while keeping a record, choose &ldquo;Hide note&rdquo; instead.
        </p>
      </Modal>
    </div>
  );
}
