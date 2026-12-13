import React from 'react';

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  size?: number | string;
  strokeWidth?: number;
  title?: string;
}

interface IconShellProps extends IconProps {
  children: React.ReactNode;
}

function IconShell({
  size = 20,
  strokeWidth = 1.5,
  title,
  className,
  children,
  ...rest
}: IconShellProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function AddIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </IconShell>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </IconShell>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M4.5 12.5l5 5 10-10.5" />
    </IconShell>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="M8.3 10.8l7.4-4.1" />
      <path d="M8.3 13.2l7.4 4.1" />
    </IconShell>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
      <path d="M3.5 10h17" />
      <path d="M8.5 14h2" />
      <path d="M13.5 14h2" />
    </IconShell>
  );
}

export function PhotoIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="9.5" r="1.5" />
      <path d="M4.5 17.5l4.8-4.8a1.2 1.2 0 0 1 1.7 0l2.2 2.2" />
      <path d="M12.5 14.5l2.2-2.2a1.2 1.2 0 0 1 1.7 0l3.1 3.2" />
    </IconShell>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
      <circle cx="12" cy="15.2" r="1.1" fill="currentColor" stroke="none" />
    </IconShell>
  );
}

export function UnlockIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V7.8a4 4 0 0 1 7.6-1.7" />
      <circle cx="12" cy="15.2" r="1.1" fill="currentColor" stroke="none" />
    </IconShell>
  );
}

export function DeleteIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M4 6.5h16" />
      <path d="M9.5 6.5V4.8a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7" />
      <path d="M6.5 6.5l1 12.5a2 2 0 0 0 2 1.8h5a2 2 0 0 0 2-1.8l1-12.5" />
      <path d="M10 11v5.5" />
      <path d="M14 11v5.5" />
    </IconShell>
  );
}

export function ReportIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M12 3.5L21 19a1.2 1.2 0 0 1-1.04 1.8H4.04A1.2 1.2 0 0 1 3 19L12 3.5Z" />
      <path d="M12 9.5v4.5" />
      <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
    </IconShell>
  );
}

export function FlagIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M5.5 21V4" />
      <path d="M5.5 4.8c2.6-1.2 5.2 1.2 7.8 0s4.2-.6 5.2.1v8.7c-1.1-.7-2.7-1.2-5.2 0s-5.2-1.2-7.8 0" />
    </IconShell>
  );
}

export function QrIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="3.5" y="3.5" width="6" height="6" rx="1" />
      <rect x="14.5" y="3.5" width="6" height="6" rx="1" />
      <rect x="3.5" y="14.5" width="6" height="6" rx="1" />
      <path d="M14.5 14.5h2.5v2.5h-2.5z" />
      <path d="M20.5 14.5v2" />
      <path d="M14.5 20.5h6v-1.5" />
      <path d="M18 17.5h2.5" />
    </IconShell>
  );
}

export function PrintIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M7 8.5V4h10v4.5" />
      <rect x="4" y="8.5" width="16" height="8" rx="2" />
      <path d="M7 14h10v6H7v-6Z" />
      <circle cx="16.5" cy="11.5" r="0.8" fill="currentColor" stroke="none" />
    </IconShell>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M12 4v11" />
      <path d="M7.5 11.5L12 16l4.5-4.5" />
      <path d="M4.5 19.5h15" />
    </IconShell>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </IconShell>
  );
}

export function FilterIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M3.5 5.5h17l-6.5 7.2v5.3l-4 2v-7.3L3.5 5.5Z" />
    </IconShell>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.75" />
    </IconShell>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M3.5 3.5l17 17" />
      <path d="M9.9 5.3A10.2 10.2 0 0 1 12 5.1c6 0 9.5 6.9 9.5 6.9a16.8 16.8 0 0 1-3.2 4.1" />
      <path d="M6.4 7.7A16.5 16.5 0 0 0 2.5 12s3.5 6.9 9.5 6.9a9.8 9.8 0 0 0 3.7-.7" />
      <path d="M10.4 10.4a2.7 2.7 0 0 0 3.2 3.2" />
    </IconShell>
  );
}

export function SparkIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M12 3.5c.8 4.4 4.1 7.7 8.5 8.5-4.4.8-7.7 4.1-8.5 8.5-.8-4.4-4.1-7.7-8.5-8.5 4.4-.8 7.7-4.1 8.5-8.5Z" />
    </IconShell>
  );
}

export function TreeIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M12 20.5V9.5" />
      <path d="M12 14l4.5-3.2" />
      <path d="M12 12.2L7.5 9.3" />
      <path d="M12 3.5c-3.8 0-6.5 2.5-6.5 5.8 0 1.4.5 2.6 1.5 3.5 1 .9 2.9 1.4 5 1.4s4-.5 5-1.4c1-.9 1.5-2.1 1.5-3.5 0-3.3-2.7-5.8-6.5-5.8Z" />
      <path d="M8.5 20.5h7" />
    </IconShell>
  );
}

export function WallGridIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="3.5" y="3.5" width="7" height="9" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="5.5" rx="1.5" />
      <rect x="3.5" y="15.5" width="7" height="5" rx="1.5" />
      <rect x="13.5" y="12" width="7" height="8.5" rx="1.5" />
    </IconShell>
  );
}

export function ConstellationIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="5.5" cy="17.5" r="1.75" />
      <circle cx="10" cy="8.5" r="1.75" />
      <circle cx="18.5" cy="6" r="1.75" />
      <circle cx="16.5" cy="15.5" r="1.75" />
      <path d="M6.4 15.9l2.8-5.8" />
      <path d="M11.7 8l5.1-1.5" />
      <path d="M11.2 9.8l4.1 4.4" />
      <path d="M17.1 13.8l1-6.1" />
    </IconShell>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M8.5 6.5h11.5" />
      <path d="M8.5 12h11.5" />
      <path d="M8.5 17.5h11.5" />
      <circle cx="4.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="17.5" r="1" fill="currentColor" stroke="none" />
    </IconShell>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M4.5 12h15" />
      <path d="M13.5 6l6 6-6 6" />
    </IconShell>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M19.5 12h-15" />
      <path d="M10.5 6l-6 6 6 6" />
    </IconShell>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M19.5 11.2A7.5 7.5 0 1 0 17.7 17" />
      <path d="M19.5 5v6.2h-6.2" />
    </IconShell>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M12 3.2l7.5 3v5.4c0 4.6-3.1 8-7.5 9.2-4.4-1.2-7.5-4.6-7.5-9.2V6.2l7.5-3Z" />
      <path d="M9.2 12.2l1.9 1.9 3.8-4" />
    </IconShell>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </IconShell>
  );
}

export function EnvelopeIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M4.5 7l7.5 5.5L19.5 7" />
    </IconShell>
  );
}

export function GiftIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="3.5" y="8.5" width="17" height="3.5" rx="1" />
      <path d="M5 12v7.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V12" />
      <path d="M12 8.5V21" />
      <path d="M12 8.5H8.8a2.3 2.3 0 1 1 0-4.6c2.2 0 3.2 4.6 3.2 4.6Z" />
      <path d="M12 8.5h3.2a2.3 2.3 0 1 0 0-4.6c-2.2 0-3.2 4.6-3.2 4.6Z" />
    </IconShell>
  );
}

export function ExternalLinkIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M14.5 4.5h5v5" />
      <path d="M19.5 4.5l-9 9" />
      <path d="M18 13.5v4.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4.5" />
    </IconShell>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </IconShell>
  );
}

export function SparkleMotionIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M13 3.5c.6 3.2 2.8 5.4 6 6-3.2.6-5.4 2.8-6 6-.6-3.2-2.8-5.4-6-6 3.2-.6 5.4-2.8 6-6Z" />
      <path d="M6.2 15.2c.3 1.4 1.2 2.3 2.6 2.6-1.4.3-2.3 1.2-2.6 2.6-.3-1.4-1.2-2.3-2.6-2.6 1.4-.3 2.3-1.2 2.6-2.6Z" />
      <path d="M18.2 16.5c.2.9.8 1.5 1.7 1.7-.9.2-1.5.8-1.7 1.7-.2-.9-.8-1.5-1.7-1.7.9-.2 1.5-.8 1.7-1.7Z" />
    </IconShell>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="M15.6 15.6l4.4 4.4" />
    </IconShell>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M6 9l6 6 6-6" />
    </IconShell>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M9 6l6 6-6 6" />
    </IconShell>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none" />
    </IconShell>
  );
}

export function WarningIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.8v5" />
      <circle cx="12" cy="16" r="0.9" fill="currentColor" stroke="none" />
    </IconShell>
  );
}

export function KeyIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l8-8" />
      <path d="M16 7l2.5 2.5" />
      <path d="M18.5 4.5L21 7" />
    </IconShell>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M12 15.5V4.5" />
      <path d="M7.5 9L12 4.5 16.5 9" />
      <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </IconShell>
  );
}

export function SlidersIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <path d="M4 7h3" />
      <path d="M11 7h9" />
      <circle cx="9" cy="7" r="2" />
      <path d="M4 12h9" />
      <path d="M17 12h3" />
      <circle cx="15" cy="12" r="2" />
      <path d="M4 17h4.5" />
      <path d="M12.5 17h7.5" />
      <circle cx="10.5" cy="17" r="2" />
    </IconShell>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <circle cx="12" cy="8" r="3.75" />
      <path d="M5 19.75a7 7 0 0 1 14 0" />
    </IconShell>
  );
}

export function GoogleGlyphIcon({
  size = 20,
  strokeWidth,
  title,
  className,
  ...rest
}: IconProps) {
  void strokeWidth;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M12 10H21.8A10 10 0 0 1 19.66 18.43L16.52 15.79A5.9 5.9 0 0 0 17.55 14H12V10Z"
        fill="#4285F4"
      />
      <path
        d="M3.17 16.69A10 10 0 0 0 19.66 18.43L16.52 15.79A5.9 5.9 0 0 1 6.79 14.77L3.17 16.69Z"
        fill="#34A853"
      />
      <path
        d="M3.17 7.31A10 10 0 0 0 3.17 16.69L6.79 14.77A5.9 5.9 0 0 1 6.79 9.23L3.17 7.31Z"
        fill="#FBBC05"
      />
      <path
        d="M19.07 4.93A10 10 0 0 0 3.17 7.31L6.79 9.23A5.9 5.9 0 0 1 16.17 7.83L19.07 4.93Z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function BuyMeACoffeeIcon({
  size = 20,
  strokeWidth = 1.75,
  title,
  className,
  ...rest
}: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M7.4 11.4c1.6.9 3.1-.7 4.6-.2 1.4.4 2.8-.8 4.6-.1l-.8 7.5a2 2 0 0 1-2 1.8h-3.6a2 2 0 0 1-2-1.8l-.8-7.2Z"
        fill="#FFFFFF"
      />
      <path
        d="M6.4 9.5h11.2l-1.1 9.6a2.3 2.3 0 0 1-2.3 2h-4.4a2.3 2.3 0 0 1-2.3-2L6.4 9.5Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 7.2a1.4 1.4 0 0 1 1.4-1.4h11.2A1.4 1.4 0 0 1 19 7.2v.9a1.4 1.4 0 0 1-1.4 1.4H6.4A1.4 1.4 0 0 1 5 8.1v-.9Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M7.5 5.8 8.3 3.9a1.2 1.2 0 0 1 1.1-.7h5.2a1.2 1.2 0 0 1 1.1.7l.8 1.9"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StoryCardIcon(props: IconProps) {
  return (
    <IconShell {...props}>
      <rect x="6.5" y="3" width="11" height="18" rx="2.5" />
      <circle cx="12" cy="11" r="2.6" />
      <circle cx="14.9" cy="6.6" r="0.8" fill="currentColor" stroke="none" />
      <path d="M9.2 17.2h5.6" />
    </IconShell>
  );
}
