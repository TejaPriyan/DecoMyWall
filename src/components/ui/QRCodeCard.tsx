'use client';

import * as React from 'react';
import QRCode from 'qrcode';
import { DownloadIcon, QrIcon } from '@/components/artwork';
import { Alert } from './Alert';
import { Button } from './Button';
import { Card } from './Card';
import { CopyButton } from './CopyButton';

export interface QRCodeCardProps {
  url: string;
  title?: string;
  subtitle?: string;
  filename?: string;
  size?: number;
  showUrl?: boolean;
  showCopyButton?: boolean;
  compact?: boolean;
  className?: string;
}

function sanitizeFilename(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'yearwoven-wall-qr';
}

export function QRCodeCard({
  url,
  title = 'Scan to open this wall',
  subtitle,
  filename = 'yearwoven-wall-qr',
  size = 200,
  showUrl = true,
  showCopyButton = true,
  compact = false,
  className = '',
}: QRCodeCardProps) {
  const [previewDataUrl, setPreviewDataUrl] = React.useState<string | null>(null);
  const [downloadPngUrl, setDownloadPngUrl] = React.useState<string | null>(null);
  const [svgMarkup, setSvgMarkup] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [downloadStatus, setDownloadStatus] = React.useState<string>('');

  React.useEffect(() => {
    let cancelled = false;
    const trimmed = url.trim();

    if (!trimmed) {
      setPreviewDataUrl(null);
      setDownloadPngUrl(null);
      setSvgMarkup(null);
      setError('A shareable link is required before a QR code can be generated.');
      return;
    }

    setError(null);

    Promise.all([
      QRCode.toDataURL(trimmed, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: Math.max(size * 2, 400),
        color: {
          dark: '#162238',
          light: '#FFFDF9',
        },
      }),
      QRCode.toDataURL(trimmed, {
        errorCorrectionLevel: 'H',
        margin: 3,
        width: 960,
        color: {
          dark: '#162238',
          light: '#FFFFFF',
        },
      }),
      QRCode.toString(trimmed, {
        type: 'svg',
        errorCorrectionLevel: 'H',
        margin: 3,
        color: {
          dark: '#162238',
          light: '#FFFFFF',
        },
      }),
    ])
      .then(([preview, highResPng, svg]) => {
        if (cancelled) return;
        setPreviewDataUrl(preview);
        setDownloadPngUrl(highResPng);
        setSvgMarkup(svg);
      })
      .catch(() => {
        if (cancelled) return;
        setPreviewDataUrl(null);
        setDownloadPngUrl(null);
        setSvgMarkup(null);
        setError('Could not generate the QR code for this link.');
      });

    return () => {
      cancelled = true;
    };
  }, [url, size]);

  const displaySize = Math.max(80, size);
  const safeBaseName = sanitizeFilename(filename);

  const handleDownloadPng = () => {
    if (!downloadPngUrl) return;
    const anchor = document.createElement('a');
    anchor.href = downloadPngUrl;
    anchor.download = `${safeBaseName}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setDownloadStatus(`Downloaded ${safeBaseName}.png`);
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = `${safeBaseName}.svg`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setDownloadStatus(`Downloaded ${safeBaseName}.svg`);
  };

  return (
    <Card
      variant="default"
      padding={compact ? 'sm' : 'md'}
      className={['flex flex-col items-center text-center', className].filter(Boolean).join(' ')}
    >
      <div className="flex items-center gap-2 text-sm yw-font-display font-semibold text-[var(--yw-ink)]">
        <QrIcon size={17} className="text-[var(--yw-accent)]" />
        <span>{title}</span>
      </div>

      {subtitle ? (
        <p className="mt-1 text-xs leading-relaxed text-[var(--yw-ink-muted)] max-w-xs">
          {subtitle}
        </p>
      ) : null}

      <div className="mt-4 flex items-center justify-center">
        {error ? (
          <Alert variant="error" className="text-left">
            {error}
          </Alert>
        ) : previewDataUrl ? (
          <div className="p-3 rounded-[var(--yw-radius-md)] bg-[#FFFDF9] border border-[#DFD6C7] shadow-[var(--yw-shadow-xs)]">
            <img
              src={previewDataUrl}
              width={displaySize}
              height={displaySize}
              alt={`QR code linking to ${subtitle ?? title}`}
              className="block rounded-[var(--yw-radius-xs)]"
              style={{ width: displaySize, height: displaySize }}
            />
          </div>
        ) : (
          <div
            role="status"
            aria-label="Generating QR code"
            className="yw-skeleton rounded-[var(--yw-radius-md)]"
            style={{ width: displaySize + 24, height: displaySize + 24 }}
          />
        )}
      </div>

      {showUrl && url ? (
        <p className="mt-3 w-full max-w-xs truncate rounded-[var(--yw-radius-sm)] bg-[var(--yw-bg-subtle)] px-3 py-1.5 text-xs yw-font-mono text-[var(--yw-ink-muted)] border border-[var(--yw-border)]">
          {url}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 w-full">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!downloadPngUrl}
          onClick={handleDownloadPng}
          leftIcon={<DownloadIcon size={15} />}
        >
          Download PNG
        </Button>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!svgMarkup}
          onClick={handleDownloadSvg}
          leftIcon={<DownloadIcon size={15} />}
        >
          Download SVG
        </Button>

        {showCopyButton && url ? <CopyButton text={url} label="Copy link" size="sm" /> : null}
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {downloadStatus}
      </span>
    </Card>
  );
}
