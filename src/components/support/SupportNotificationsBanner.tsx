"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  InfoIcon,
  SparkIcon,
} from "@/components/artwork";
import { Button, buttonClasses } from "@/components/ui";
import type { SupportStatus, SupportTicketDTO } from "@/lib/support/support-request";

export interface SupportNotificationsBannerProps {
  context?: "dashboard" | "help" | "wall";
  currentWallSlug?: string;
  showAllStatuses?: boolean;
  refreshKey?: number;
  className?: string;
}

const STATUS_BADGE_STYLES: Record<
  SupportStatus,
  { label: string; badgeClass: string }
> = {
  resolved: {
    label: "Resolved",
    badgeClass:
      "border-[#79d8ba]/45 bg-[#79d8ba]/18 text-[#9ef0d6]",
  },
  in_progress: {
    label: "In progress",
    badgeClass:
      "border-[#e4ca90]/45 bg-[#d2b579]/18 text-[#f3dfb1]",
  },
  open: {
    label: "Open",
    badgeClass:
      "border-white/20 bg-white/10 text-[#d8e6e0]",
  },
  closed: {
    label: "Closed",
    badgeClass:
      "border-white/15 bg-white/5 text-[#b6cac2]",
  },
};

export function SupportNotificationsBanner({
  context = "dashboard",
  currentWallSlug,
  showAllStatuses = false,
  refreshKey = 0,
  className = "",
}: SupportNotificationsBannerProps) {
  const [tickets, setTickets] = useState<SupportTicketDTO[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dismissingIds, setDismissingIds] = useState<Record<string, boolean>>({});

  const loadTickets = useCallback(async () => {
    try {
      const response = await fetch("/api/support", { cache: "no-store" });
      if (!response.ok) return;
      const body = (await response.json().catch(() => null)) as {
        authenticated?: boolean;
        tickets?: SupportTicketDTO[];
      } | null;
      if (body && Array.isArray(body.tickets)) {
        setTickets(body.tickets);
      }
    } catch {
      // Quietly fail so notification banners never disrupt core workflows.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets, refreshKey]);

  async function handleDismiss(ticketId: string) {
    setDismissingIds((prev) => ({ ...prev, [ticketId]: true }));
    setTickets((prev) =>
      prev.map((item) =>
        item.id === ticketId ? { ...item, dismissed: true } : item
      )
    );

    try {
      await fetch(`/api/support/${encodeURIComponent(ticketId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dismissed: true }),
      });
    } catch {
      // Keep optimistic dismissal if transient network issue happens.
    } finally {
      setDismissingIds((prev) => {
        const next = { ...prev };
        delete next[ticketId];
        return next;
      });
    }
  }

  if (!loaded || tickets.length === 0) {
    return null;
  }

  // Highlight unread resolved or active in-progress updates prominently across pages.
  const prominentNotifications = tickets.filter((ticket) => {
    if (ticket.dismissed) return false;
    if (ticket.status === "resolved" || ticket.status === "in_progress") {
      if (
        context === "wall" &&
        currentWallSlug &&
        ticket.wallSlug &&
        ticket.wallSlug !== currentWallSlug
      ) {
        return false;
      }
      return true;
    }
    return false;
  });

  const secondaryHistory = showAllStatuses
    ? tickets.filter(
        (ticket) => !prominentNotifications.some((n) => n.id === ticket.id)
      )
    : [];

  if (prominentNotifications.length === 0 && secondaryHistory.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className={["space-y-3 text-left", className].filter(Boolean).join(" ")}
    >
      {prominentNotifications.map((ticket) => {
        const isResolved = ticket.status === "resolved";
        const bodyText =
          ticket.resolutionNote?.trim() || ticket.defaultStatusMessage;
        const canOpenWall = Boolean(
          ticket.wallSlug &&
            !(context === "wall" && currentWallSlug === ticket.wallSlug)
        );
        const isDismissing = Boolean(dismissingIds[ticket.id]);

        return (
          <section
            key={ticket.id}
            role="status"
            aria-label={`Support update ${ticket.shortRef}`}
            className={[
              "rounded-[24px] border p-4 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.6)] yw-pop-in",
              isResolved
                ? "border-[#79d8ba]/45 bg-[#0f332c]/95 text-[#f5f8f4]"
                : "border-[#e4ca90]/45 bg-[#102e2a]/95 text-[#f5f8f4]",
            ].join(" ")}
          >
            <div className="flex items-start gap-3">
              <span
                className={[
                  "mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                  isResolved
                    ? "border-[#79d8ba]/40 bg-[#79d8ba]/18 text-[#79d8ba]"
                    : "border-[#e4ca90]/40 bg-[#d2b579]/18 text-[#e4ca90]",
                ].join(" ")}
              >
                {isResolved ? <CheckIcon size={16} /> : <ClockIcon size={16} />}
              </span>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={[
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]",
                      STATUS_BADGE_STYLES[ticket.status].badgeClass,
                    ].join(" ")}
                  >
                    <span>{STATUS_BADGE_STYLES[ticket.status].label}</span>
                    <span>&middot;</span>
                    <span>#{ticket.shortRef}</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#b9cec6]">
                    {ticket.issueLabel}
                  </span>
                </div>

                <p className="yw-font-display text-sm sm:text-[15px] font-semibold text-[#f5f8f4]">
                  {isResolved
                    ? "Support update: Issue resolved"
                    : "We are reviewing your support request"}
                </p>

                <p className="text-xs leading-relaxed text-[#cde0d8]">
                  {bodyText}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  {canOpenWall && ticket.wallSlug ? (
                    <Link
                      href={`/w/${ticket.wallSlug}`}
                      className={buttonClasses({
                        variant: "gold",
                        size: "sm",
                      })}
                    >
                      <SparkIcon size={13} />
                      <span>Open wall</span>
                      <ArrowRightIcon size={13} />
                    </Link>
                  ) : null}

                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    disabled={isDismissing}
                    onClick={() => void handleDismiss(ticket.id)}
                  >
                    {isDismissing ? "Dismissing..." : "Got it"}
                  </Button>
                </div>
              </div>

              <button
                type="button"
                aria-label={`Dismiss notification ${ticket.shortRef}`}
                disabled={isDismissing}
                onClick={() => void handleDismiss(ticket.id)}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#b9cec6] hover:bg-white/10 hover:text-[#f5f8f4] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          </section>
        );
      })}

      {secondaryHistory.length > 0 ? (
        <section
          aria-label="Your support request status"
          className="rounded-[22px] border border-white/14 bg-[#0d2723]/92 divide-y divide-white/10 overflow-hidden"
        >
          <div className="px-4 py-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e4ca90] yw-font-display">
              <InfoIcon size={14} />
              <span>Your support requests</span>
            </span>
            <span className="text-[11px] text-[#a9c2b8]">
              {secondaryHistory.length}{" "}
              {secondaryHistory.length === 1 ? "request" : "requests"}
            </span>
          </div>

          {secondaryHistory.map((ticket) => {
            const badge = STATUS_BADGE_STYLES[ticket.status];
            const summaryText =
              ticket.resolutionNote?.trim() || ticket.defaultStatusMessage;
            return (
              <div key={ticket.id} className="px-4 py-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={[
                        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]",
                        badge.badgeClass,
                      ].join(" ")}
                    >
                      {badge.label}
                    </span>
                    <span className="text-xs font-semibold text-[#f5f8f4] truncate">
                      {ticket.issueLabel}
                    </span>
                  </div>
                  <span className="text-[11px] yw-font-mono text-[#a9c2b8]">
                    #{ticket.shortRef}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#c2d4cd]">
                  {summaryText}
                </p>
                {ticket.status === "resolved" && ticket.wallSlug ? (
                  <div className="pt-0.5">
                    <Link
                      href={`/w/${ticket.wallSlug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#e4ca90] underline underline-offset-4 hover:text-[#f5f8f4]"
                    >
                      <span>Open your wall</span>
                      <ArrowRightIcon size={12} />
                    </Link>
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
