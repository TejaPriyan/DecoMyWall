'use client';

import * as React from 'react';
import type { StageDimensionMode } from './three/types';

export const VIEW_DIMENSION_STORAGE_KEY = 'yearwoven:view-dimension';

export function useViewDimension(defaultMode: StageDimensionMode = '3d') {
  const [mode, setModeState] = React.useState<StageDimensionMode>(defaultMode);
  const [webglFailed, setWebglFailed] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_DIMENSION_STORAGE_KEY);
      if (saved === '2d' || saved === '3d') {
        setModeState(saved);
      }
    } catch {
      // Ignore storage access errors (private browsing, etc.)
    }
  }, []);

  const setMode = React.useCallback((next: StageDimensionMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(VIEW_DIMENSION_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const handleWebGLUnavailable = React.useCallback(() => {
    setWebglFailed(true);
    setModeState('2d');
  }, []);

  return {
    mode: webglFailed ? '2d' : mode,
    requestedMode: mode,
    setMode,
    webglFailed,
    handleWebGLUnavailable,
  };
}

export interface ViewDimensionToggleProps {
  mode: StageDimensionMode;
  onChange: (mode: StageDimensionMode) => void;
  disabled3d?: boolean;
  size?: 'xs' | 'sm';
  className?: string;
}

export function ViewDimensionToggle({
  mode,
  onChange,
  disabled3d = false,
  size = 'xs',
  className = '',
}: ViewDimensionToggleProps) {
  const padClass = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-2.5 py-1 text-[0.7rem]';

  return (
    <div
      role="group"
      aria-label="Switch between 3D and 2D view"
      className={[
        'inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-black/35 p-0.5 backdrop-blur-md',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {(['3d', '2d'] as const).map((option) => {
        const active = mode === option;
        const isDisabled = option === '3d' && disabled3d;
        return (
          <button
            key={option}
            type="button"
            disabled={isDisabled}
            aria-pressed={active}
            title={
              isDisabled
                ? '3D view is unavailable on this device'
                : option === '3d'
                  ? 'Interactive 3D diorama view'
                  : 'Classic 2D illustrated view'
            }
            onClick={() => onChange(option)}
            className={[
              'rounded-full font-semibold uppercase tracking-wide yw-font-display transition-all',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d2b579]',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              padClass,
              active
                ? 'bg-[#d2b579] text-[#0b2522] shadow-xs'
                : 'text-[#c2d4cd] hover:text-white',
            ].join(' ')}
          >
            {option.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
