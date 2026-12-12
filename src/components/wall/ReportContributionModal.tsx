'use client';

import * as React from 'react';
import { Alert, Button, Modal, Select, Textarea } from '@/components/ui';
import { FIELD_LIMITS, REPORT_REASONS } from '@/config/brand';
import type {
  ApiErrorResponse,
  PublicContributionDTO,
  ReportReason,
} from '@/types/yearwoven';
import { getContributionExcerpt, getContributorLabel } from './wall-utils';

export interface ReportContributionModalProps {
  slug: string;
  contribution: PublicContributionDTO | null;
  isSample?: boolean;
  onClose: () => void;
}

export function ReportContributionModal({
  slug,
  contribution,
  isSample = false,
  onClose,
}: ReportContributionModalProps) {
  const [reason, setReason] = React.useState<ReportReason>('privacy');
  const [details, setDetails] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (contribution) {
      setReason('privacy');
      setDetails('');
      setError(null);
      setSubmittedMessage(null);
      setSubmitting(false);
    }
  }, [contribution]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!contribution || isSample) return;

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/guest/walls/${encodeURIComponent(slug)}/report`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contribution_id: contribution.id,
            reason,
            details: details.trim() || null,
          }),
        }
      );

      const data = (await response.json().catch(() => ({}))) as
        | { message?: string }
        | ApiErrorResponse;

      if (!response.ok) {
        const apiError = data as ApiErrorResponse;
        if (response.status === 429 && apiError.retryAfterSeconds) {
          const minutes = Math.max(1, Math.ceil(apiError.retryAfterSeconds / 60));
          setError(
            `${apiError.error || 'Too many reports submitted recently.'} Please wait about ${minutes} ${
              minutes === 1 ? 'minute' : 'minutes'
            } before trying again.`
          );
        } else {
          setError(
            apiError.error ||
              'We could not submit your report right now. Please try again.'
          );
        }
        return;
      }

      setSubmittedMessage(
        (data as { message?: string }).message ??
          'Thank you. Your report has been sent to the wall creator for review.'
      );
    } catch {
      setError(
        'A network error prevented your report from being sent. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(contribution)}
      onClose={onClose}
      title="Report this contribution"
      description="Reports are sent directly to the wall creator so they can hide or remove content that does not belong."
      size="md"
    >
      {contribution ? (
        <div className="space-y-4">
          <div className="rounded-[var(--yw-radius-md)] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] p-3.5 text-sm">
            <p className="font-semibold text-[var(--yw-ink)]">
              Note by {getContributorLabel(contribution)}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--yw-ink-muted)]">
              {getContributionExcerpt(contribution, 160)}
            </p>
          </div>

          {isSample ? (
            <div className="space-y-4">
              <Alert variant="info" title="Sample wall preview">
                This is a fictional sample wall, so reporting is disabled here. On real
                Yearwoven walls, guests can report any note or photo directly to the wall
                creator for moderation review.
              </Alert>
              <div className="flex justify-end">
                <Button type="button" variant="secondary" onClick={onClose}>
                  Close preview
                </Button>
              </div>
            </div>
          ) : submittedMessage ? (
            <div className="space-y-4">
              <Alert variant="success" title="Report received">
                {submittedMessage}
              </Alert>
              <div className="flex justify-end">
                <Button type="button" variant="primary" onClick={onClose}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? <Alert variant="error">{error}</Alert> : null}

              <Select
                id="report-reason-select"
                name="reportReason"
                label="Reason for reporting"
                required
                value={reason}
                onChange={(event) => setReason(event.target.value as ReportReason)}
                options={REPORT_REASONS.map((item) => ({
                  value: item.value,
                  label: item.label,
                }))}
              />

              <Textarea
                id="report-details-textarea"
                name="reportDetails"
                label="Additional details (optional)"
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                maxLength={FIELD_LIMITS.reportDetails}
                rows={3}
                placeholder="Share helpful context for the wall creator..."
                hint="Avoid including sensitive personal details unless needed for the creator to identify the issue."
              />

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onClose}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  loading={submitting}
                  loadingText="Sending report..."
                >
                  Submit report
                </Button>
              </div>
            </form>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
