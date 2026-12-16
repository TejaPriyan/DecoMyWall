'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AddIcon,
  ChevronRightIcon,
  CloseIcon,
  GiftIcon,
  InfoIcon,
  LogoMark,
  MenuIcon,
  ShieldIcon,
  SparkIcon,
  UserIcon,
} from '@/components/artwork';
import {
  BRAND_MOTTO,
  BRAND_NAME,
  MEMORY_YEAR,
  WISH_YEAR,
} from '@/config/brand';
import { buttonClasses } from '@/components/ui/Button';
import { MotionToggleButton } from '@/components/ui/MotionPreferenceProvider';
import {
  extractUserDisplayName,
  getAuthProviderLabel,
  getShortUserName,
} from '@/lib/supabase/auth-helpers';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export interface SiteHeaderProps {
  isSignedIn?: boolean;
  transparent?: boolean;
  brandLabel?: string;
  className?: string;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function acquireBodyScrollLock(): () => void {
  const body = document.body;
  const count = Number(body.dataset.ywScrollLocks || '0');
  if (count === 0) {
    body.dataset.ywPrevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
  }
  body.dataset.ywScrollLocks = String(count + 1);

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = Number(body.dataset.ywScrollLocks || '1');
    const next = Math.max(0, current - 1);
    if (next === 0) {
      body.style.overflow = body.dataset.ywPrevOverflow ?? '';
      delete body.dataset.ywScrollLocks;
      delete body.dataset.ywPrevOverflow;
    } else {
      body.dataset.ywScrollLocks = String(next);
    }
  };
}

interface HeaderAuthState {
  signedIn: boolean;
  isAnonymous: boolean;
  displayName: string | null;
  email: string | null;
  providerLabel: string;
}

export function SiteHeader({
  isSignedIn,
  transparent = false,
  brandLabel = BRAND_MOTTO,
  className = '',
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [authState, setAuthState] = React.useState<HeaderAuthState | null>(null);
  const menuId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const dialogRef = React.useRef<HTMLDivElement | null>(null);
  const restoreFocusOnCloseRef = React.useRef(true);

  React.useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      const next = window.scrollY > 12;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;

    const applyUser = (
      user:
        | {
            email?: string | null;
            is_anonymous?: boolean;
            user_metadata?: Record<string, unknown>;
            app_metadata?: Record<string, unknown>;
          }
        | null
        | undefined
    ) => {
      if (!active) return;
      if (!user) {
        setAuthState({
          signedIn: false,
          isAnonymous: false,
          displayName: null,
          email: null,
          providerLabel: '',
        });
        return;
      }
      setAuthState({
        signedIn: true,
        isAnonymous: Boolean(user.is_anonymous),
        displayName: extractUserDisplayName(user.user_metadata),
        email: user.email ?? null,
        providerLabel: getAuthProviderLabel(user),
      });
    };

    supabase.auth
      .getSession()
      .then(({ data }) => applyUser(data.session?.user ?? null))
      .catch(() => undefined);

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUser(session?.user ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleHeaderSignOut = React.useCallback(async () => {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut().catch(() => undefined);
      }
      setAuthState({
        signedIn: false,
        isAnonymous: false,
        displayName: null,
        email: null,
        providerLabel: '',
      });
      restoreFocusOnCloseRef.current = false;
      setMenuOpen(false);
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname;
        const nextTarget = currentPath.startsWith('/w/')
          ? `/auth?next=${encodeURIComponent(currentPath)}`
          : '/auth';
        window.location.assign(nextTarget);
      }
    } finally {
      setSigningOut(false);
    }
  }, []);

  React.useEffect(() => {
    restoreFocusOnCloseRef.current = false;
    setMenuOpen(false);
  }, [pathname]);

  const closeForNavigation = React.useCallback(() => {
    restoreFocusOnCloseRef.current = false;
    setMenuOpen(false);
  }, []);

  const dismissMenu = React.useCallback(() => {
    restoreFocusOnCloseRef.current = true;
    setMenuOpen(false);
  }, []);

  React.useEffect(() => {
    if (!menuOpen || !mounted) return;

    const triggerButton = triggerRef.current;
    const releaseScrollLock = acquireBodyScrollLock();

    const focusTimer = window.setTimeout(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        dialog.focus();
      }
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissMenu();
        return;
      }

      if (event.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      releaseScrollLock();
      if (restoreFocusOnCloseRef.current && triggerButton?.isConnected) {
        triggerButton.focus();
      }
      restoreFocusOnCloseRef.current = true;
    };
  }, [menuOpen, mounted, dismissMenu]);

  const isActivePath = (href: string) => {
    if (!pathname) return false;
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const effectiveSignedIn = authState ? authState.signedIn : isSignedIn;
  const isPermanentAccount = Boolean(authState?.signedIn && !authState.isAnonymous);
  const shortHeaderName = isPermanentAccount
    ? getShortUserName(authState?.displayName, authState?.email)
    : null;
  const fullAccountLabel =
    authState?.displayName || authState?.email || (authState?.isAnonymous ? 'Guest session' : null);

  const quickLink =
    effectiveSignedIn === false && isSignedIn === false
      ? { href: '/auth', label: 'Sign in' }
      : {
          href: '/dashboard',
          label: shortHeaderName ? shortHeaderName : 'My Walls',
        };

  const menuModal =
    menuOpen && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[55] flex items-start sm:items-center justify-center p-4 pt-16 sm:p-6"
            role="presentation"
          >
            <div
              aria-hidden="true"
              onClick={dismissMenu}
              className="fixed inset-0 bg-[#04100e]/75 backdrop-blur-[4px]"
            />

            <div
              ref={dialogRef}
              id={menuId}
              role="dialog"
              aria-modal="true"
              aria-label="Deco My Wall menu"
              tabIndex={-1}
              className="relative z-10 w-full max-w-[390px] rounded-[28px] border border-white/15 bg-[#0d2b27]/95 backdrop-blur-xl text-[#f5f8f4] p-5 shadow-[0_28px_60px_-14px_rgba(2,10,8,0.75)] yw-pop-in focus-visible:outline-none"
            >
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <LogoMark size={30} variant="light" />
                  <div className="min-w-0">
                    <p className="yw-font-display text-base font-semibold text-[#f5f8f4] leading-tight truncate">
                      {brandLabel}
                    </p>
                    <p className="text-xs text-[#c2d4cd]">
                      {BRAND_NAME} {MEMORY_YEAR} -&gt; {WISH_YEAR}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={dismissMenu}
                  aria-label="Close menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#f5f8f4] hover:bg-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                >
                  <CloseIcon size={17} />
                </button>
              </div>

              {authState?.signedIn ? (
                <div className="mt-4 rounded-2xl border border-[#d2b579]/35 bg-white/[0.07] p-3.5 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d2b579]/20 border border-[#d2b579]/40 text-[#f3dfb1]">
                      <UserIcon size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#e4ca90]">
                        {authState.isAnonymous
                          ? 'Guest session'
                          : `Signed in with ${authState.providerLabel}`}
                      </p>
                      <p className="yw-font-display text-sm font-semibold text-[#f5f8f4] truncate">
                        {fullAccountLabel}
                      </p>
                      {authState.displayName && authState.email ? (
                        <p className="text-[11px] text-[#c2d4cd] truncate">
                          {authState.email}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleHeaderSignOut()}
                    className="shrink-0 rounded-full border border-[#e5898d]/45 bg-[#c74449]/25 px-3 py-1.5 text-[11px] font-semibold text-[#ffd7d9] hover:bg-[#c74449]/40 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
                  >
                    {signingOut ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              ) : null}

              <div className="mt-4">
                <Link
                  href="/create"
                  onClick={closeForNavigation}
                  className={buttonClasses({ variant: 'primary', size: 'md', fullWidth: true })}
                >
                  <AddIcon size={16} />
                  <span>Deco a new wall</span>
                </Link>
              </div>

              <nav
                data-site-nav="true"
                aria-label="Primary navigation"
                className="mt-4 rounded-2xl border border-white/12 bg-white/[0.05] divide-y divide-white/10 overflow-hidden"
              >
                <Link
                  href="/dashboard"
                  onClick={closeForNavigation}
                  aria-current={isActivePath('/dashboard') ? 'page' : undefined}
                  className={[
                    'flex items-center justify-between gap-3 px-4 py-3 text-sm yw-font-display font-medium transition-colors',
                    isActivePath('/dashboard')
                      ? 'bg-white/12 text-[#e4ca90]'
                      : 'text-[#f5f8f4] hover:bg-white/10',
                  ].join(' ')}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <GiftIcon size={16} className="text-[#d2b579]" />
                    <span>My {MEMORY_YEAR} walls</span>
                  </span>
                  <ChevronRightIcon size={15} className="text-[#c2d4cd]" />
                </Link>

                <Link
                  href="/sample"
                  onClick={closeForNavigation}
                  aria-current={isActivePath('/sample') ? 'page' : undefined}
                  className={[
                    'flex items-center justify-between gap-3 px-4 py-3 text-sm yw-font-display font-medium transition-colors',
                    isActivePath('/sample')
                      ? 'bg-white/12 text-[#e4ca90]'
                      : 'text-[#f5f8f4] hover:bg-white/10',
                  ].join(' ')}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <SparkIcon size={16} className="text-[#e5898d]" />
                    <span>Try sample wall</span>
                  </span>
                  <ChevronRightIcon size={15} className="text-[#c2d4cd]" />
                </Link>

                <Link
                  href="/privacy"
                  onClick={closeForNavigation}
                  aria-current={isActivePath('/privacy') ? 'page' : undefined}
                  className={[
                    'flex items-center justify-between gap-3 px-4 py-3 text-sm yw-font-display font-medium transition-colors',
                    isActivePath('/privacy')
                      ? 'bg-white/12 text-[#e4ca90]'
                      : 'text-[#f5f8f4] hover:bg-white/10',
                  ].join(' ')}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ShieldIcon size={16} className="text-[#79d8ba]" />
                    <span>Privacy</span>
                  </span>
                  <ChevronRightIcon size={15} className="text-[#c2d4cd]" />
                </Link>

                <Link
                  href="/help"
                  onClick={closeForNavigation}
                  aria-current={isActivePath('/help') ? 'page' : undefined}
                  className={[
                    'flex items-center justify-between gap-3 px-4 py-3 text-sm yw-font-display font-medium transition-colors',
                    isActivePath('/help')
                      ? 'bg-white/12 text-[#e4ca90]'
                      : 'text-[#f5f8f4] hover:bg-white/10',
                  ].join(' ')}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <InfoIcon size={16} className="text-[#e4ca90]" />
                    <span>Help &amp; Recover Wall</span>
                  </span>
                  <ChevronRightIcon size={15} className="text-[#c2d4cd]" />
                </Link>

                <Link
                  href={isPermanentAccount ? '/dashboard' : '/auth'}
                  onClick={closeForNavigation}
                  aria-current={
                    isActivePath(isPermanentAccount ? '/dashboard' : '/auth')
                      ? 'page'
                      : undefined
                  }
                  className={[
                    'flex items-center justify-between gap-3 px-4 py-3 text-sm yw-font-display font-medium transition-colors',
                    isActivePath(isPermanentAccount ? '/dashboard' : '/auth')
                      ? 'bg-white/12 text-[#e4ca90]'
                      : 'text-[#f5f8f4] hover:bg-white/10',
                  ].join(' ')}
                >
                  <span>
                    {isPermanentAccount
                      ? `Account (${shortHeaderName ?? 'Signed in'})`
                      : authState?.isAnonymous
                        ? 'Link Google or Email'
                        : 'Sign in'}
                  </span>
                  <ChevronRightIcon size={15} className="text-[#c2d4cd]" />
                </Link>

                {authState?.signedIn ? (
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={() => void handleHeaderSignOut()}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-sm yw-font-display font-semibold text-[#f5a3a7] hover:bg-[#c74449]/20 disabled:opacity-60 transition-colors text-left"
                  >
                    <span>
                      {signingOut
                        ? 'Signing out...'
                        : authState.isAnonymous
                          ? 'Sign out (End guest session)'
                          : 'Sign out'}
                    </span>
                    <ChevronRightIcon size={15} className="text-[#f5a3a7]/80" />
                  </button>
                ) : null}
              </nav>

              <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#c2d4cd]">
                  Decorative motion
                </span>
                <MotionToggleButton
                  compact
                  className="bg-white/10 border-white/20 text-[#f5f8f4] hover:bg-white/15 hover:text-[#ffffff]"
                />
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <header
      data-site-header="true"
      data-transparent={transparent ? 'true' : undefined}
      data-scrolled={scrolled ? 'true' : 'false'}
      className={[
        'sticky top-0 z-[30] w-full sm:px-4 sm:pt-3 pointer-events-none yw-no-print',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="pointer-events-auto relative mx-auto w-full max-w-[460px]">
        <div
          className={[
            'yw-site-header-bar flex items-center justify-between gap-2 h-[58px] px-3.5',
            'bg-[#FFF9F2]/95 backdrop-blur-md text-[#33252C]',
            'border-b sm:border-[1.5px] border-[#E8D9CB] sm:rounded-full',
            'shadow-[0_8px_22px_-10px_rgba(51,37,44,0.2)]',
            'transition-[background-color,border-color,box-shadow] duration-200',
          ].join(' ')}
        >
          <Link
            href="/"
            aria-label={`${BRAND_NAME} — ${brandLabel} home`}
            className="yw-site-header-brand inline-flex items-center gap-2 rounded-full pl-0.5 pr-2 py-1 text-[#33252C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]"
          >
            <LogoMark size={28} variant={transparent ? 'light' : 'color'} />
            <span className="yw-font-display text-base font-semibold tracking-tight leading-none">
              {brandLabel}
            </span>
          </Link>

          <div className="flex items-center gap-1.5">
            <Link
              href={quickLink.href}
              aria-current={isActivePath(quickLink.href) ? 'page' : undefined}
              title={
                fullAccountLabel
                  ? `Signed in as ${fullAccountLabel} — Open My Walls`
                  : undefined
              }
              className={[
                'yw-site-header-control inline-flex items-center gap-1.5 rounded-full px-3 h-9 text-xs font-semibold yw-font-display transition-colors max-w-[136px]',
                'border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]',
                isActivePath(quickLink.href)
                  ? 'bg-[#FDEAE9] text-[#922A30] border-[#E8B5B8]'
                  : 'bg-[#FFFFFF] text-[#33252C] border-[#E8D9CB] hover:bg-[#F6ECE1]',
              ].join(' ')}
            >
              {isPermanentAccount ? (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-[#2fa37b]"
                />
              ) : (
                <GiftIcon size={14} className="text-[#c74449] shrink-0" />
              )}
              <span className="truncate">{quickLink.label}</span>
            </Link>

            <button
              ref={triggerRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => {
                if (menuOpen) {
                  dismissMenu();
                } else {
                  setMenuOpen(true);
                }
              }}
              className="yw-site-header-control inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8D9CB] bg-[#FFFFFF] text-[#33252C] hover:bg-[#F6ECE1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)]"
            >
              {menuOpen ? <CloseIcon size={17} /> : <MenuIcon size={17} />}
            </button>
          </div>
        </div>
      </div>

      {menuModal}
    </header>
  );
}
