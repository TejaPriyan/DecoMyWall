'use client';

import * as React from 'react';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
  content?: React.ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  ariaLabel?: string;
  variant?: 'underline' | 'pills';
  className?: string;
  listClassName?: string;
  panelClassName?: string;
}

export function Tabs({
  items,
  value,
  defaultValue,
  onChange,
  ariaLabel = 'Sections',
  variant = 'pills',
  className = '',
  listClassName = '',
  panelClassName = '',
}: TabsProps) {
  const baseId = React.useId();
  const isControlled = value !== undefined;
  const firstEnabledId = items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? '';
  const [internalValue, setInternalValue] = React.useState<string>(defaultValue ?? firstEnabledId);
  const rawActiveId = isControlled ? value : internalValue;
  const activeId = items.some((item) => item.id === rawActiveId && !item.disabled)
    ? rawActiveId
    : firstEnabledId;
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const selectTab = (id: string) => {
    if (!isControlled) {
      setInternalValue(id);
    }
    onChange?.(id);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const enabledIndices = items
      .map((item, idx) => (!item.disabled ? idx : -1))
      .filter((idx) => idx !== -1);

    if (enabledIndices.length === 0) return;

    const pos = enabledIndices.indexOf(currentIndex);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowLeft') {
      nextIndex = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      nextIndex = enabledIndices[0];
    } else if (event.key === 'End') {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const target = items[nextIndex];
      if (target) {
        selectTab(target.id);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  const hasPanels = items.some((item) => item.content !== undefined);

  return (
    <div className={['w-full', className].filter(Boolean).join(' ')}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={[
          'flex items-center overflow-x-auto',
          variant === 'underline'
            ? 'gap-1 border-b border-[var(--yw-border)]'
            : 'gap-1.5 p-1.5 rounded-full bg-[var(--yw-bg-subtle)] border border-[var(--yw-border)]',
          listClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {items.map((item, index) => {
          const isSelected = item.id === activeId;
          const tabId = `${baseId}-tab-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;

          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={hasPanels ? panelId : undefined}
              tabIndex={isSelected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => selectTab(item.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={[
                'inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs sm:text-sm yw-font-display font-semibold transition-all duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yw-focus-ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--yw-bg)]',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                variant === 'underline'
                  ? [
                      'px-3.5 py-2.5 -mb-px border-b-2',
                      isSelected
                        ? 'border-[var(--yw-accent)] text-[var(--yw-ink)]'
                        : 'border-transparent text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)] hover:border-[var(--yw-border-strong)]',
                    ].join(' ')
                  : [
                      'px-3.5 py-2 rounded-full',
                      isSelected
                        ? 'bg-[var(--yw-surface-elevated)] text-[var(--yw-ink)] shadow-[var(--yw-shadow-xs)] border border-[var(--yw-border)]'
                        : 'text-[var(--yw-ink-muted)] hover:text-[var(--yw-ink)] border border-transparent',
                    ].join(' '),
              ].join(' ')}
            >
              {item.icon ? <span className="inline-flex shrink-0">{item.icon}</span> : null}
              <span>{item.label}</span>
              {item.badge !== undefined ? (
                <span
                  className={[
                    'inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs tabular-nums',
                    isSelected
                      ? 'bg-[var(--yw-accent-soft)] text-[var(--yw-accent)]'
                      : 'bg-[var(--yw-surface)] text-[var(--yw-ink-muted)]',
                  ].join(' ')}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {hasPanels
        ? items.map((item) => {
            const isSelected = item.id === activeId;
            const tabId = `${baseId}-tab-${item.id}`;
            const panelId = `${baseId}-panel-${item.id}`;

            if (!isSelected) return null;

            return (
              <div
                key={item.id}
                id={panelId}
                role="tabpanel"
                aria-labelledby={tabId}
                tabIndex={0}
                className={['pt-4 focus-visible:outline-none', panelClassName]
                  .filter(Boolean)
                  .join(' ')}
              >
                {item.content}
              </div>
            );
          })
        : null}
    </div>
  );
}
