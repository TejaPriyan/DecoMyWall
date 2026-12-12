'use client';

import * as React from 'react';
import { SparkleMotionIcon } from '@/components/artwork';

const STORAGE_KEY = 'yearwoven:reduced-motion';

export interface MotionPreferenceContextValue {
  reducedMotion: boolean;
  setReducedMotion: (value: boolean) => void;
  toggleReducedMotion: () => void;
  hasMounted: boolean;
}

const MotionPreferenceContext = React.createContext<MotionPreferenceContextValue>({
  reducedMotion: false,
  setReducedMotion: () => undefined,
  toggleReducedMotion: () => undefined,
  hasMounted: false,
});

export interface MotionPreferenceProviderProps {
  children: React.ReactNode;
}

export function MotionPreferenceProvider({ children }: MotionPreferenceProviderProps) {
  const [reducedMotion, setReducedMotionState] = React.useState<boolean>(false);
  const [hasExplicitChoice, setHasExplicitChoice] = React.useState<boolean>(false);
  const [hasMounted, setHasMounted] = React.useState<boolean>(false);

  React.useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      saved = null;
    }

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    if (saved === 'true' || saved === 'false') {
      const parsed = saved === 'true';
      setReducedMotionState(parsed);
      setHasExplicitChoice(true);
      document.documentElement.setAttribute('data-reduced-motion', parsed ? 'true' : 'false');
    } else if (mediaQuery) {
      setReducedMotionState(mediaQuery.matches);
      document.documentElement.setAttribute(
        'data-reduced-motion',
        mediaQuery.matches ? 'true' : 'false'
      );
    }

    setHasMounted(true);

    if (!mediaQuery) return;
    const handleMediaChange = (event: MediaQueryListEvent) => {
      try {
        const currentSaved = window.localStorage.getItem(STORAGE_KEY);
        if (currentSaved === 'true' || currentSaved === 'false') return;
      } catch {
        // Ignore storage read errors and follow system setting.
      }
      setReducedMotionState(event.matches);
      document.documentElement.setAttribute(
        'data-reduced-motion',
        event.matches ? 'true' : 'false'
      );
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, []);

  React.useEffect(() => {
    if (!hasMounted) return;
    document.documentElement.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'false');
    if (hasExplicitChoice) {
      try {
        window.localStorage.setItem(STORAGE_KEY, reducedMotion ? 'true' : 'false');
      } catch {
        // Ignore localStorage write errors (e.g. private browsing restrictions).
      }
    }
  }, [reducedMotion, hasExplicitChoice, hasMounted]);

  const setReducedMotion = React.useCallback((value: boolean) => {
    setHasExplicitChoice(true);
    setReducedMotionState(value);
  }, []);

  const toggleReducedMotion = React.useCallback(() => {
    setHasExplicitChoice(true);
    setReducedMotionState((prev) => !prev);
  }, []);

  const contextValue = React.useMemo<MotionPreferenceContextValue>(
    () => ({
      reducedMotion,
      setReducedMotion,
      toggleReducedMotion,
      hasMounted,
    }),
    [reducedMotion, setReducedMotion, toggleReducedMotion, hasMounted]
  );

  return (
    <MotionPreferenceContext.Provider value={contextValue}>
      {children}
    </MotionPreferenceContext.Provider>
  );
}

export function useMotionPreference(): MotionPreferenceContextValue {
  return React.useContext(MotionPreferenceContext);
}

export interface MotionToggleButtonProps {
  compact?: boolean;
  className?: string;
}

export function MotionToggleButton({
  compact = false,
  className = '',
}: MotionToggleButtonProps) {
  const { reducedMotion, toggleReducedMotion } = useMotionPreference();

  const label = reducedMotion ? 'Motion: Off' : 'Motion: Subtle';
  const ariaLabel = reducedMotion
    ? 'Decorative animations are turned off. Activate to enable subtle decorative motion.'
    : 'Subtle decorative animations are enabled. Activate to reduce motion.';

  return (
    <button
      type="button"
      onClick={toggleReducedMotion}
      aria-pressed={reducedMotion}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={[
        'inline-flex items-center gap-1.5 rounded-full border border-[var(--yw-border)]',
        'bg-[var(--yw-surface)] text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)] hover:border-[var(--yw-border-strong)]',
        'text-xs font-medium transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--yw-bg)]',
        compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <SparkleMotionIcon
        size={15}
        className={reducedMotion ? 'opacity-50' : 'text-[var(--yw-gold)]'}
      />
      <span>{label}</span>
    </button>
  );
}
