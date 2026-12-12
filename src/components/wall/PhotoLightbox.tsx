'use client';

import * as React from 'react';
import { ArrowLeftIcon, ArrowRightIcon, PhotoIcon } from '@/components/artwork';
import { Button, Modal } from '@/components/ui';
import type { PublicMediaDTO } from '@/types/yearwoven';

export interface PhotoGalleryGridProps {
  media: PublicMediaDTO[];
  authorLabel: string;
  onOpenLightbox: (media: PublicMediaDTO[], startIndex: number, authorLabel: string) => void;
  compact?: boolean;
}

export function PhotoGalleryGrid({
  media,
  authorLabel,
  onOpenLightbox,
  compact = false,
}: PhotoGalleryGridProps) {
  if (!media || media.length === 0) return null;

  const sorted = [...media].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div
      className={[
        'grid gap-2.5',
        sorted.length === 1
          ? 'grid-cols-1'
          : sorted.length === 2
            ? 'grid-cols-2'
            : 'grid-cols-2 sm:grid-cols-3',
      ].join(' ')}
    >
      {sorted.map((item, idx) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onOpenLightbox(sorted, idx, authorLabel)}
          aria-label={`View photo ${idx + 1} of ${sorted.length}: ${item.alt_text || 'Shared memory photo'}`}
          className="group relative overflow-hidden rounded-[var(--yw-radius-md)] border border-[var(--yw-border)] bg-[var(--yw-bg-subtle)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--yw-surface)]"
        >
          <img
            src={item.thumb_url || item.url}
            alt={item.alt_text || `Photo shared by ${authorLabel}`}
            loading="lazy"
            className={[
              'w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]',
              compact
                ? 'h-28 sm:h-32'
                : sorted.length === 1
                  ? 'max-h-72 h-56'
                  : 'h-36 sm:h-40',
            ].join(' ')}
          />
          <span className="sr-only">Open larger photo</span>
          <span
            aria-hidden="true"
            className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#162238]/80 px-2 py-0.5 text-[0.7rem] font-medium text-[#FBF7F0] opacity-90 group-hover:opacity-100"
          >
            <PhotoIcon size={12} />
            <span>View</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export interface PhotoLightboxState {
  media: PublicMediaDTO[];
  index: number;
  authorLabel: string;
}

export interface PhotoLightboxProps {
  state: PhotoLightboxState | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function PhotoLightbox({ state, onClose, onNavigate }: PhotoLightboxProps) {
  const media = state?.media ?? [];
  const currentIndex = state?.index ?? 0;
  const currentPhoto = media[currentIndex] ?? null;

  React.useEffect(() => {
    if (!state || media.length <= 1) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNavigate((currentIndex + 1) % media.length);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onNavigate((currentIndex - 1 + media.length) % media.length);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [state, media.length, currentIndex, onNavigate]);

  return (
    <Modal
      open={Boolean(state && currentPhoto)}
      onClose={onClose}
      title={state ? `Photo from ${state.authorLabel}` : 'Photo viewer'}
      description={
        media.length > 1
          ? `Photo ${currentIndex + 1} of ${media.length}. Use arrow keys or buttons to move between photos.`
          : undefined
      }
      size="xl"
      footer={
        media.length > 1 ? (
          <div className="flex items-center justify-between w-full gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeftIcon size={15} />}
              onClick={() => onNavigate((currentIndex - 1 + media.length) % media.length)}
            >
              Previous
            </Button>
            <span className="text-xs font-medium text-[var(--yw-ink-muted)] tabular-nums">
              {currentIndex + 1} / {media.length}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              rightIcon={<ArrowRightIcon size={15} />}
              onClick={() => onNavigate((currentIndex + 1) % media.length)}
            >
              Next
            </Button>
          </div>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      {currentPhoto ? (
        <figure className="space-y-3">
          <div className="flex items-center justify-center rounded-[var(--yw-radius-md)] bg-[#162238]/5 border border-[var(--yw-border)] p-2">
            <img
              src={currentPhoto.url}
              alt={currentPhoto.alt_text || `Photo shared by ${state?.authorLabel ?? 'contributor'}`}
              className="max-h-[62vh] w-auto max-w-full rounded-[var(--yw-radius-sm)] object-contain"
            />
          </div>
          {currentPhoto.alt_text ? (
            <figcaption className="text-sm leading-relaxed text-[var(--yw-ink-muted)]">
              <span className="font-medium text-[var(--yw-ink)]">Photo description: </span>
              {currentPhoto.alt_text}
            </figcaption>
          ) : null}
        </figure>
      ) : null}
    </Modal>
  );
}
