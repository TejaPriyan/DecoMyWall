"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  EnvelopeIcon,
  FlagIcon,
  InfoIcon,
  KeyIcon,
  LockIcon,
  ShieldIcon,
  SparkIcon,
  WarningIcon,
} from "@/components/artwork";
import { Alert, Button, Input, Textarea, buttonClasses } from "@/components/ui";
import { SupportNotificationsBanner } from "@/components/support/SupportNotificationsBanner";
import { BRAND_MOTTO, MEMORY_YEAR } from "@/config/brand";
import {
  isSupportIssueType,
  SUPPORT_ISSUE_OPTIONS,
  type SupportIssueType,
} from "@/lib/support/support-request";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const ISSUE_ICONS: Record<SupportIssueType, React.ReactNode> = {
  recover_wall: <KeyIcon size={15} />,
  signin_issue: <LockIcon size={15} />,
  bug_report: <WarningIcon size={15} />,
  feedback: <FlagIcon size={15} />,
};

interface SubmittedTicket {
  shortRef: string;
  issueType: SupportIssueType;
  email: string;
}

export function HelpClient() {
  const searchParams = useSearchParams();
  const initialIssueParam = searchParams.get("issue");
  const initialWallParam = searchParams.get("wall")?.trim() ?? "";

  const [issueType, setIssueType] = useState<SupportIssueType>(() =>
    isSupportIssueType(initialIssueParam) ? initialIssueParam : "recover_wall"
  );
  const [wallInput, setWallInput] = useState<string>(() => {
    if (!initialWallParam) return "";
    if (
      initialWallParam.startsWith("http://") ||
      initialWallParam.startsWith("https://") ||
      initialWallParam.startsWith("/w/")
    ) {
      return initialWallParam;
    }
    return `/w/${initialWallParam}`;
  });
  const [contactEmail, setContactEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [isGuestSession, setIsGuestSession] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notificationRefreshKey, setNotificationRefreshKey] = useState(0);
  const [submittedTicket, setSubmittedTicket] =
    useState<SubmittedTicket | null>(null);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      initialWallParam &&
      !initialWallParam.startsWith("http://") &&
      !initialWallParam.startsWith("https://")
    ) {
      const normalizedPath = initialWallParam.startsWith("/w/")
        ? initialWallParam
        : `/w/${initialWallParam}`;
      setWallInput(`${window.location.origin}${normalizedPath}`);
    }
  }, [initialWallParam]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const user = data.session?.user;
        if (!user) return;
        if (user.is_anonymous) {
          setIsGuestSession(true);
        } else if (user.email) {
          setSessionEmail(user.email);
          setContactEmail((prev) => (prev.trim() ? prev : user.email ?? ""));
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  const selectedOption = useMemo(
    () =>
      SUPPORT_ISSUE_OPTIONS.find((item) => item.value === issueType) ??
      SUPPORT_ISSUE_OPTIONS[0],
    [issueType]
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const trimmedEmail = contactEmail.trim().toLowerCase();
    const trimmedWall = wallInput.trim();
    const trimmedMessage = message.trim();

    const localErrors: Record<string, string> = {};
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      localErrors.contact_email = "Please enter a valid email address.";
    }
    if (issueType === "recover_wall" && !trimmedWall) {
      localErrors.wall_input =
        "Please paste your wall link so we can locate your wall.";
    }
    if (issueType !== "recover_wall" && trimmedMessage.length < 5) {
      localErrors.message =
        "Please describe the issue or feedback in at least a few words.";
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setErrorMessage(Object.values(localErrors)[0] ?? "Please check the form.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          issue_type: issueType,
          contact_email: trimmedEmail,
          wall_input: trimmedWall || null,
          message: trimmedMessage || null,
          company_website: honeypot,
        }),
      });

      const body = (await response.json().catch(() => null)) as {
        ok?: boolean;
        shortRef?: string;
        error?: string;
        details?: Record<string, string[]>;
      } | null;

      if (!response.ok || !body?.ok) {
        if (body?.details) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(body.details)) {
            if (messages?.[0]) mapped[key] = messages[0];
          }
          setFieldErrors(mapped);
        }
        setErrorMessage(
          body?.error ??
            "Could not send your request right now. Please try again."
        );
        return;
      }

      setSubmittedTicket({
        shortRef: body.shortRef ?? "RECEIVED",
        issueType,
        email: trimmedEmail,
      });
      setNotificationRefreshKey((prev) => prev + 1);
      setMessage("");
    } catch {
      setErrorMessage(
        "Network error while sending your request. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c2d4cd] hover:text-[#f5f8f4]"
        >
          <ArrowLeftIcon size={14} />
          <span>Back to {BRAND_MOTTO}</span>
        </Link>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] yw-font-display text-[#e4ca90]">
          Help &amp; Wall Recovery
        </p>
        <h1 className="yw-font-display text-2xl sm:text-3xl font-bold text-[#f5f8f4]">
          Need help with your wall?
        </h1>
        <p className="text-xs sm:text-sm leading-relaxed text-[#c2d4cd]">
          Lost access to a Guest-created wall, stuck signing in, or want to
          report an issue? Try a 10-second self-fix below or send a private
          request directly to the site team.
        </p>
      </div>

      <SupportNotificationsBanner
        context="help"
        showAllStatuses
        refreshKey={notificationRefreshKey}
      />

      {/* Quick self-fix accordion */}
      <section
        aria-label="Quick self-fix guide"
        className="rounded-[24px] border border-white/14 bg-[#102e2a]/90 divide-y divide-white/10 overflow-hidden"
      >
        <div className="px-4 py-3 flex items-center gap-2">
          <InfoIcon size={15} className="text-[#e4ca90] shrink-0" />
          <h2 className="yw-font-display text-sm font-semibold text-[#f5f8f4]">
            Quick self-fixes (check these first)
          </h2>
        </div>

        <details className="group px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#f5f8f4]">
            <span>Created a wall in Guest mode and cannot read new notes?</span>
            <ChevronDownIcon
              size={15}
              className="shrink-0 text-[#c2d4cd] transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2 space-y-2 text-xs leading-relaxed text-[#c2d4cd]">
            <p>
              Guest sessions live inside the exact browser where you first
              created the wall (for example, Chrome vs. Safari vs. Instagram&apos;s
              in-app browser).
            </p>
            <p>
              First, try opening your wall link in the same browser you created
              it in. If it still shows a lock, sign in once with Google or Email
              on the{" "}
              <Link
                href="/auth"
                className="font-semibold text-[#e4ca90] underline underline-offset-4"
              >
                Sign-in page
              </Link>
              , then submit the{" "}
              <strong className="font-semibold text-[#f5f8f4]">
                Recover Guest Wall
              </strong>{" "}
              form below so we can transfer your wall to your account.
            </p>
          </div>
        </details>

        <details className="group px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#f5f8f4]">
            <span>Google sign-in stuck or looping in Instagram / WhatsApp?</span>
            <ChevronDownIcon
              size={15}
              className="shrink-0 text-[#c2d4cd] transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2 space-y-2 text-xs leading-relaxed text-[#c2d4cd]">
            <p>
              Instagram and WhatsApp open links in a temporary in-app browser
              that blocks Google sign-in cookies. Tap the top-right menu
              (&hellip;) and choose{" "}
              <strong className="font-semibold text-[#f5f8f4]">
                Open in Chrome / Safari
              </strong>
              , then sign in there.
            </p>
            <p>
              Already stuck in an empty Guest session? Open the top-right menu
              on any page and tap{" "}
              <strong className="font-semibold text-[#f5f8f4]">Sign out</strong>
              , then tap{" "}
              <strong className="font-semibold text-[#f5f8f4]">
                Continue with Google
              </strong>
              .
            </p>
          </div>
        </details>

        <details className="group px-4 py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#f5f8f4]">
            <span>Accidentally made an Open Wall or want to delete a wall?</span>
            <ChevronDownIcon
              size={15}
              className="shrink-0 text-[#c2d4cd] transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="mt-2 text-xs leading-relaxed text-[#c2d4cd]">
            Open your wall while signed in, tap{" "}
            <strong className="font-semibold text-[#f5f8f4]">Manage</strong>,
            and switch your privacy mode to{" "}
            <strong className="font-semibold text-[#f5f8f4]">
              Secret notes ON
            </strong>{" "}
            or{" "}
            <strong className="font-semibold text-[#f5f8f4]">
              Hide whole wall
            </strong>
            . You can also permanently delete any wall inside Manage or My{" "}
            {MEMORY_YEAR} Walls.
          </div>
        </details>
      </section>

      {/* Main Support / Complaint / Recovery Form */}
      {submittedTicket ? (
        <section
          aria-live="polite"
          className="rounded-[26px] border border-[#79d8ba]/40 bg-[#102e2a]/95 p-5 text-center space-y-4 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.55)] yw-pop-in"
        >
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#79d8ba]/20 text-[#79d8ba] border border-[#79d8ba]/40 mx-auto">
            <CheckIcon size={22} />
          </div>

          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#d2b579]/40 bg-[#d2b579]/15 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#f3dfb1]">
              <span>Reference #{submittedTicket.shortRef}</span>
            </p>
            <h2 className="yw-font-display text-xl font-bold text-[#f5f8f4]">
              Request received
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[#c2d4cd]">
              Your request was saved privately under{" "}
              <strong className="font-semibold text-[#f5f8f4]">
                {submittedTicket.email}
              </strong>
              .
            </p>
          </div>

          {submittedTicket.issueType === "recover_wall" ? (
            <div className="rounded-2xl border border-[#e4ca90]/35 bg-[#0b2522]/85 p-3.5 text-left space-y-1.5 text-xs leading-relaxed text-[#c2d4cd]">
              <p className="font-semibold text-[#e4ca90] inline-flex items-center gap-1.5">
                <SparkIcon size={13} />
                <span>Important step to speed up wall recovery</span>
              </p>
              <p>
                Make sure you have signed in at least once on{" "}
                <strong className="font-semibold text-[#f5f8f4]">
                  Sign in
                </strong>{" "}
                using{" "}
                <strong className="font-semibold text-[#f5f8f4]">
                  {submittedTicket.email}
                </strong>{" "}
                (Google or Email). Once linked, your wall will automatically
                appear inside My {MEMORY_YEAR} Walls and every secret note will
                unlock.
              </p>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 pt-1">
            {submittedTicket.issueType === "recover_wall" ? (
              <Link
                href="/auth"
                className={buttonClasses({
                  variant: "gold",
                  size: "md",
                  fullWidth: true,
                })}
              >
                <span>Open Sign-in page</span>
                <ArrowRightIcon size={15} />
              </Link>
            ) : null}
            <Link
              href="/dashboard"
              className={buttonClasses({
                variant: "primary",
                size: "md",
                fullWidth: true,
              })}
            >
              <span>Go to My {MEMORY_YEAR} Walls</span>
              <ArrowRightIcon size={15} />
            </Link>
            <Button
              type="button"
              variant="glass"
              size="sm"
              fullWidth
              onClick={() => {
                setSubmittedTicket(null);
                setErrorMessage(null);
              }}
            >
              Send another request
            </Button>
          </div>
        </section>
      ) : (
        <section
          aria-label="Contact support and wall recovery form"
          className="rounded-[26px] border border-white/15 bg-[#102e2a]/92 p-5 space-y-4 shadow-[0_16px_34px_-14px_rgba(0,0,0,0.55)]"
        >
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] yw-font-display text-[#e4ca90]">
              Support &amp; Complaint Box
            </p>
            <h2 className="yw-font-display text-lg font-semibold text-[#f5f8f4]">
              Send a private request
            </h2>
          </div>

          {isGuestSession && issueType === "recover_wall" ? (
            <Alert variant="warning" title="Sign in once with Google or Email first">
              <p className="text-xs leading-relaxed">
                You are currently in a Guest session. To receive your recovered
                wall permanently, sign in once with Google or Email on the{" "}
                <Link
                  href="/auth"
                  className="font-semibold underline underline-offset-2"
                >
                  Sign-in page
                </Link>
                , then enter that same email below.
              </p>
            </Alert>
          ) : null}

          {sessionEmail ? (
            <p className="rounded-2xl border border-[#79d8ba]/30 bg-[#79d8ba]/10 px-3.5 py-2 text-xs text-[#d6f5ea]">
              Signed in as{" "}
              <strong className="font-semibold text-white">
                {sessionEmail}
              </strong>{" "}
              — we pre-filled your email below.
            </p>
          ) : null}

          {errorMessage ? (
            <Alert variant="error" title="Could not submit request">
              {errorMessage}
            </Alert>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Issue type 2x2 selector */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-[#f5f8f4]">
                What do you need help with?
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {SUPPORT_ISSUE_OPTIONS.map((option) => {
                  const selected = option.value === issueType;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setIssueType(option.value);
                        setErrorMessage(null);
                        setFieldErrors({});
                      }}
                      className={[
                        "flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-semibold yw-font-display transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4ca90]",
                        selected
                          ? "border-[#e4ca90] bg-[#d2b579]/20 text-[#f5f8f4] shadow-sm"
                          : "border-white/14 bg-white/[0.04] text-[#c2d4cd] hover:bg-white/[0.09] hover:text-[#f5f8f4]",
                      ].join(" ")}
                    >
                      <span
                        className={
                          selected ? "text-[#e4ca90]" : "text-[#9cb5ad]"
                        }
                      >
                        {ISSUE_ICONS[option.value]}
                      </span>
                      <span className="truncate">{option.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs leading-relaxed text-[#c2d4cd]">
                {selectedOption.description}
              </p>
            </fieldset>

            {/* Anti-spam honeypot (hidden from humans) */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="support-company-website">Website</label>
              <input
                id="support-company-website"
                name="company_website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <Input
              id="support-wall-input"
              label={
                selectedOption.requiresWallLink
                  ? "Your wall link"
                  : "Wall link (optional)"
              }
              type="text"
              name="wall_input"
              placeholder="https://decomywall.mylittlepet.in/w/..."
              maxLength={320}
              required={selectedOption.requiresWallLink}
              value={wallInput}
              onChange={(e) => setWallInput(e.target.value)}
              error={fieldErrors.wall_input}
              hint={
                selectedOption.requiresWallLink
                  ? "Paste the wall link you shared with friends so we can find and re-link your wall."
                  : "Paste your wall link if your issue is about a specific wall."
              }
              disabled={submitting}
            />

            <Input
              id="support-contact-email"
              label={
                selectedOption.requiresWallLink
                  ? "Google / Email account to link"
                  : "Your email address"
              }
              type="email"
              name="contact_email"
              autoComplete="email"
              placeholder="you@gmail.com"
              maxLength={160}
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              error={fieldErrors.contact_email}
              hint={selectedOption.emailHint}
              leftAdornment={<EnvelopeIcon size={16} />}
              disabled={submitting}
            />

            <Textarea
              id="support-message"
              label={
                selectedOption.requiresWallLink
                  ? "Extra details (optional)"
                  : "Describe your issue or complaint"
              }
              name="message"
              rows={4}
              maxLength={1500}
              required={!selectedOption.requiresWallLink}
              placeholder={selectedOption.messagePlaceholder}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              error={fieldErrors.message}
              disabled={submitting}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              loadingText="Sending request..."
              disabled={submitting}
            >
              {issueType === "recover_wall"
                ? "Send Wall Recovery Request"
                : "Send Support Request"}
            </Button>
          </form>

          <p className="pt-3 border-t border-white/10 flex items-start gap-2 text-[11px] leading-relaxed text-[#c2d4cd]">
            <ShieldIcon
              size={14}
              className="mt-0.5 shrink-0 text-[#e4ca90]"
            />
            <span>
              Your email, wall link, and message are strictly private and stored
              securely for the site administrator only. Nothing submitted here
              is ever shown publicly. Need direct email help? Write to{" "}
              <a
                href="mailto:decomywall05@gmail.com"
                className="font-semibold text-[#e4ca90] underline underline-offset-2 hover:text-[#f5f8f4]"
              >
                decomywall05@gmail.com
              </a>
              .
            </span>
          </p>
        </section>
      )}
    </div>
  );
}
