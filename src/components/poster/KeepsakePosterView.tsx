'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowLeftIcon,
  CalendarIcon,
  DownloadIcon,
  EnvelopeIcon,
  PrintIcon,
  ShieldIcon,
  SparkIcon,
} from '@/components/artwork';
import { PosterFrameArtwork } from '@/components/artwork';
import { Alert, Badge, Button, buttonClasses } from '@/components/ui';
import { BRAND_NAME, MEMORY_YEAR, WISH_YEAR } from '@/config/brand';
import type { PublicWallDTO } from '@/types/yearwoven';
import {
  getContributorLabel,
  getMonthLabelForContribution,
  getWallDisplayTitle,
} from '@/components/wall/wall-utils';
import {
  filterPosterContributions,
  generateKeepsakePosterSvg,
  type PosterContributionItem,
} from './poster-svg';

export interface KeepsakePosterViewProps {
  wall: PublicWallDTO;
  contributions: PosterContributionItem[];
  isCreator?: boolean;
  isSample?: boolean;
  includeUnpublished?: boolean;
  onToggleIncludeUnpublished?: (next: boolean) => void;
  loadingUnpublished?: boolean;
  backHref?: string;
  hideBackLink?: boolean;
}

function toSafeFilename(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'yearwoven-keepsake-poster';
}

export function KeepsakePosterView({
  wall,
  contributions,
  isCreator = false,
  isSample = false,
  includeUnpublished = false,
  onToggleIncludeUnpublished,
  loadingUnpublished = false,
  backHref,
  hideBackLink = false,
}: KeepsakePosterViewProps) {
  const [downloadStatus, setDownloadStatus] = React.useState<string | null>(null);

  const visibleContributions = React.useMemo(
    () => filterPosterContributions(contributions, Boolean(isCreator && includeUnpublished)),
    [contributions, isCreator, includeUnpublished]
  );

  const memoryCount = visibleContributions.filter((c) => Boolean(c.memory_text?.trim())).length;
  const wishCount = visibleContributions.filter((c) => Boolean(c.wish_text?.trim())).length;
  const tinyPlans = visibleContributions.filter((c) =>
    Boolean(c.shared_plan_text?.trim())
  );
  const lockedOpenWhenCount = visibleContributions.filter(
    (c) => Boolean(c.open_when_prompt?.trim()) && c.is_open_when_locked
  ).length;

  const wallTitle = getWallDisplayTitle(wall);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadSvg = () => {
    const svg = generateKeepsakePosterSvg({
      wall,
      contributions: visibleContributions,
      includeUnpublished: Boolean(isCreator && includeUnpublished),
    });

    const filename = `${toSafeFilename(
      `yearwoven-${wall.recipient_display_name}-${MEMORY_YEAR}-${WISH_YEAR}-poster`
    )}.svg`;

    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    setDownloadStatus(`Downloaded ${filename}`);
  };

  return (
    <div className="space-y-6">
      {/* Screen-only action bar (hidden in @media print via .yw-no-print) */}
      <div className="yw-no-print rounded-[var(--yw-radius-lg)] border border-[var(--yw-border)] bg-[var(--yw-surface)] p-4 sm:p-5 shadow-[var(--yw-shadow-xs)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            {!hideBackLink && backHref ? (
              <Link
                href={backHref}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--yw-accent)] hover:underline mb-1"
              >
                <ArrowLeftIcon size={14} />
                <span>Back to memory wall</span>
              </Link>
            ) : null}
            <h1 className="yw-font-serif text-xl sm:text-2xl font-semibold text-[var(--yw-ink)]">
              Printable Keepsake Poster
            </h1>
            <p className="text-sm text-[var(--yw-ink-muted)]">
              Save as a PDF using your browser print dialog, or download a standalone vector SVG poster.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="primary"
              leftIcon={<PrintIcon size={16} />}
              onClick={handlePrint}
            >
              Print / Save as PDF
            </Button>
            <Button
              type="button"
              variant="secondary"
              leftIcon={<DownloadIcon size={16} />}
              onClick={handleDownloadSvg}
            >
              Download Keepsake SVG
            </Button>
            {!hideBackLink && backHref ? (
              <Link
                href={backHref}
                className={buttonClasses({ variant: 'ghost', size: 'md' })}
              >
                Return to wall
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-[var(--yw-border)]">
          <p className="inline-flex items-start gap-2 text-xs leading-relaxed text-[var(--yw-ink-muted)]">
            <ShieldIcon size={15} className="mt-0.5 shrink-0 text-[var(--yw-accent)]" />
            <span>
              Privacy default: hidden, pending, removed, and sealed Open-When note contents are excluded automatically.
              {lockedOpenWhenCount > 0
                ? ` (${lockedOpenWhenCount} sealed Open-When ${
                    lockedOpenWhenCount === 1 ? 'note remains' : 'notes remain'
                  } redacted.)`
                : ''}
            </span>
          </p>

          {isCreator && !isSample && onToggleIncludeUnpublished ? (
            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[var(--yw-ink)] cursor-pointer shrink-0 rounded-[var(--yw-radius-sm)] border border-[var(--yw-border-strong)] bg-[var(--yw-bg-subtle)] px-3 py-2">
              <input
                id="poster-include-unpublished"
                name="includeUnpublished"
                type="checkbox"
                checked={includeUnpublished}
                disabled={loadingUnpublished}
                onChange={(event) => onToggleIncludeUnpublished(event.target.checked)}
                className="h-4 w-4 rounded border-[var(--yw-border-strong)] accent-[var(--yw-accent)]"
              />
              <span>
                {loadingUnpublished
                  ? 'Loading hidden and pending notes...'
                  : 'Creator opt-in: include hidden & pending notes'}
              </span>
            </label>
          ) : null}
        </div>

        {downloadStatus ? (
          <Alert variant="success" onDismiss={() => setDownloadStatus(null)}>
            {downloadStatus}
          </Alert>
        ) : null}
      </div>

      {/* Printable Archival Poster Sheet */}
      <div className="yw-poster-sheet rounded-[16px]">
        <PosterFrameArtwork
          brandName={BRAND_NAME}
          yearLabel={`${MEMORY_YEAR} - ${WISH_YEAR}`}
        >
          <header className="yw-poster-header text-center space-y-3 pb-6 border-b border-[#D8CEBC]">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#1F4E46]">
              {BRAND_NAME} Keepsake Archive - {MEMORY_YEAR} to {WISH_YEAR}
            </p>
            <h2 className="yw-font-serif text-3xl sm:text-4xl font-semibold text-[#162238] leading-tight">
              {wallTitle}
            </h2>
            <p className="yw-font-serif text-lg text-[#4A453E]">
              Gathered for {wall.recipient_display_name}
            </p>
            {wall.relationship_note ? (
              <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#5B554D]">
                {wall.relationship_note}
              </p>
            ) : null}

            {/* Summary statistics row */}
            <dl className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#DFD6C5] bg-[#F3ECE0]/70 p-4 text-center">
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#5B554D]">
                  Notes Included
                </dt>
                <dd className="mt-1 yw-font-serif text-2xl font-semibold text-[#162238] tabular-nums">
                  {visibleContributions.length}
                </dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#5B554D]">
                  {MEMORY_YEAR} Memories
                </dt>
                <dd className="mt-1 yw-font-serif text-2xl font-semibold text-[#162238] tabular-nums">
                  {memoryCount}
                </dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#5B554D]">
                  {WISH_YEAR} Wishes
                </dt>
                <dd className="mt-1 yw-font-serif text-2xl font-semibold text-[#162238] tabular-nums">
                  {wishCount}
                </dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-[#5B554D]">
                  Tiny Plans
                </dt>
                <dd className="mt-1 yw-font-serif text-2xl font-semibold text-[#162238] tabular-nums">
                  {tinyPlans.length}
                </dd>
              </div>
            </dl>
          </header>

          {/* Memories & Wishes Grid */}
          <section
            aria-label="Collected memories and wishes"
            className="yw-poster-section mt-6 space-y-4"
          >
            <h3 className="yw-font-serif text-xl font-semibold text-[#162238]">
              Memories from {MEMORY_YEAR} &amp; Wishes for {WISH_YEAR}
            </h3>

            {visibleContributions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#D8CEBC] bg-[#FFFDF9] p-6 text-center text-sm text-[#5B554D]">
                No published notes are available for printing on this wall yet.
              </p>
            ) : (
              <div className="yw-poster-grid grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleContributions.map((item) => {
                  const author = getContributorLabel(item);
                  const monthLabel = getMonthLabelForContribution(item);
                  const moderationStatus =
                    'moderation_status' in item ? item.moderation_status : 'published';
                  const canShowOpenWhenText =
                    Boolean(item.open_when_prompt?.trim()) &&
                    !item.is_open_when_locked &&
                    Boolean(item.open_when_text?.trim());

                  return (
                    <article
                      key={item.id}
                      className="yw-poster-card rounded-xl border border-[#DDD3C1] bg-[#FFFDF9] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECE4D6] pb-2">
                        <h4 className="yw-font-serif text-base font-semibold text-[#162238]">
                          {author}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {monthLabel ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4E46]">
                              <CalendarIcon size={12} />
                              <span>{monthLabel}</span>
                            </span>
                          ) : null}
                          {moderationStatus !== 'published' ? (
                            <Badge
                              variant={moderationStatus === 'pending' ? 'pending' : 'hidden'}
                              size="sm"
                            >
                              {moderationStatus}
                            </Badge>
                          ) : null}
                        </div>
                      </div>

                      {item.media && item.media.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {item.media.map((photo) => (
                            <img
                              key={photo.id}
                              src={photo.thumb_url || photo.url}
                              alt={photo.alt_text || `Photo from ${author}`}
                              className="h-24 w-24 rounded-md border border-[#DDD3C1] object-cover"
                            />
                          ))}
                        </div>
                      ) : null}

                      {item.memory_text ? (
                        <div className="space-y-1">
                          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#5B554D]">
                            {MEMORY_YEAR} Memory
                          </p>
                          <p className="text-sm leading-relaxed text-[#252320] whitespace-pre-wrap">
                            {item.memory_text}
                          </p>
                        </div>
                      ) : null}

                      {item.wish_text ? (
                        <div className="rounded-lg border border-[#E6DEC9] bg-[#F7F2E8] p-3 space-y-1">
                          <p className="inline-flex items-center gap-1 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#1F4E46]">
                            <SparkIcon size={11} />
                            <span>{WISH_YEAR} Wish</span>
                          </p>
                          <p className="yw-font-serif text-sm leading-relaxed text-[#162238] whitespace-pre-wrap">
                            {item.wish_text}
                          </p>
                        </div>
                      ) : null}

                      {item.shared_plan_text ? (
                        <div className="space-y-0.5">
                          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#8C641E]">
                            Tiny Plan for {WISH_YEAR}
                          </p>
                          <p className="text-xs leading-relaxed text-[#252320] whitespace-pre-wrap">
                            {item.shared_plan_text}
                          </p>
                        </div>
                      ) : null}

                      {canShowOpenWhenText ? (
                        <div className="rounded-lg border border-[#DCD4E6] bg-[#F6F3FA] p-3 space-y-1">
                          <p className="inline-flex items-center gap-1 text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-[#554773]">
                            <EnvelopeIcon size={11} />
                            <span>{item.open_when_prompt}</span>
                          </p>
                          <p className="text-xs leading-relaxed text-[#252320] whitespace-pre-wrap">
                            {item.open_when_text}
                          </p>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Dedicated Tiny Plans Section */}
          {tinyPlans.length > 0 ? (
            <section
              aria-label={`Tiny plans for ${WISH_YEAR}`}
              className="yw-poster-section mt-7 rounded-xl border border-[#D4A44C]/55 bg-[#FBF6EA] p-5 space-y-3"
            >
              <h3 className="yw-font-serif text-xl font-semibold text-[#162238]">
                Tiny Plans for {WISH_YEAR}
              </h3>
              <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#252320]">
                {tinyPlans.map((item, idx) => (
                  <li key={item.id} className="yw-poster-card flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4A44C]/25 text-xs font-semibold text-[#162238] tabular-nums">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="leading-snug">{item.shared_plan_text}</p>
                      <p className="mt-0.5 text-xs text-[#5B554D]">
                        With {getContributorLabel(item)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </PosterFrameArtwork>
      </div>
    </div>
  );
}
