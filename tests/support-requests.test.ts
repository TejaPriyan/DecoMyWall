import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  canUserAccessSupportTicket,
  createSupportRequestSchema,
  DEFAULT_RECOVER_WALL_MESSAGE,
  extractWallSlugFromInput,
  getDefaultSupportStatusMessage,
  hasVerifiedEmailAccess,
  SUPPORT_ISSUE_OPTIONS,
  toSupportTicketDTO,
  type SupportTicketRow,
} from "@/lib/support/support-request";

const ROOT = path.resolve(__dirname, "..");

describe("Support, Complaint Box, and Guest-Wall Recovery", () => {
  it("extracts wall slugs cleanly from full URLs, subpaths, relative paths, and bare slugs", () => {
    expect(
      extractWallSlugFromInput(
        "https://decomywall.mylittlepet.in/w/4mkPMJ21xDv7o090sG8vTPdYAOQgZjJc"
      )
    ).toEqual({
      wall_slug: "4mkPMJ21xDv7o090sG8vTPdYAOQgZjJc",
      wall_url:
        "https://decomywall.mylittlepet.in/w/4mkPMJ21xDv7o090sG8vTPdYAOQgZjJc",
    });

    expect(
      extractWallSlugFromInput(
        "https://decomywall.mylittlepet.in/w/AbcDef_123456/manage?tab=privacy"
      )
    ).toEqual({
      wall_slug: "AbcDef_123456",
      wall_url:
        "https://decomywall.mylittlepet.in/w/AbcDef_123456/manage?tab=privacy",
    });

    expect(extractWallSlugFromInput("/w/SampleSlug9876")).toEqual({
      wall_slug: "SampleSlug9876",
      wall_url: "/w/SampleSlug9876",
    });

    expect(extractWallSlugFromInput("w/SampleSlug9876")).toEqual({
      wall_slug: "SampleSlug9876",
      wall_url: "/w/SampleSlug9876",
    });

    expect(extractWallSlugFromInput("SampleSlug9876")).toEqual({
      wall_slug: "SampleSlug9876",
      wall_url: "/w/SampleSlug9876",
    });

    expect(extractWallSlugFromInput("   ")).toEqual({
      wall_slug: null,
      wall_url: null,
    });
  });

  it("validates Guest-wall recovery and complaint payloads and sanitizes untrusted text", () => {
    const recovery = createSupportRequestSchema.safeParse({
      issue_type: "recover_wall",
      contact_email: "  Alice.Example@GMAIL.COM ",
      wall_input: "https://decomywall.mylittlepet.in/w/AbCdEf1234567890",
      message: "",
    });
    expect(recovery.success).toBe(true);
    if (recovery.success) {
      expect(recovery.data.contact_email).toBe("alice.example@gmail.com");
      expect(recovery.data.wall_slug).toBe("AbCdEf1234567890");
      expect(recovery.data.message).toBe(DEFAULT_RECOVER_WALL_MESSAGE);
    }

    const recoveryMissingWall = createSupportRequestSchema.safeParse({
      issue_type: "recover_wall",
      contact_email: "alice@example.com",
      wall_input: "",
      message: "Help me find my wall",
    });
    expect(recoveryMissingWall.success).toBe(false);

    const feedbackShort = createSupportRequestSchema.safeParse({
      issue_type: "feedback",
      contact_email: "alice@example.com",
      message: "hi",
    });
    expect(feedbackShort.success).toBe(false);

    const feedbackSanitized = createSupportRequestSchema.safeParse({
      issue_type: "bug_report",
      contact_email: "bob@example.com",
      wall_input: null,
      message: "<script>alert(1)</script>Photo upload gave an error on iPhone.",
    });
    expect(feedbackSanitized.success).toBe(true);
    if (feedbackSanitized.success) {
      expect(feedbackSanitized.data.message).toBe(
        "Photo upload gave an error on iPhone."
      );
      expect(feedbackSanitized.data.wall_slug).toBeNull();
    }

    const invalidEmail = createSupportRequestSchema.safeParse({
      issue_type: "signin_issue",
      contact_email: "not-an-email",
      message: "Google sign in looped inside Instagram",
    });
    expect(invalidEmail.success).toBe(false);

    expect(SUPPORT_ISSUE_OPTIONS.map((o) => o.value)).toEqual([
      "recover_wall",
      "signin_issue",
      "bug_report",
      "feedback",
    ]);
  });

  it("enforces strict private RLS and revokes anon/authenticated access in 0005_support_requests.sql", () => {
    const migrationPath = path.join(
      ROOT,
      "supabase",
      "migrations",
      "0005_support_requests.sql"
    );
    expect(fs.existsSync(migrationPath)).toBe(true);
    const sql = fs.readFileSync(migrationPath, "utf8");

    expect(sql).toMatch(/create\s+table\s+if\s+not\s+exists\s+public\.support_requests/i);
    expect(sql).toMatch(
      /alter\s+table\s+public\.support_requests\s+enable\s+row\s+level\s+security\s*;/i
    );
    expect(sql).toMatch(
      /revoke\s+all\s+on\s+public\.support_requests\s+from\s+anon\s*,\s*authenticated\s*;/i
    );
    // Zero public/anon/authenticated policies so visitors can never read support tickets
    expect(sql).not.toMatch(/create\s+policy/i);
  });

  it("wires /help recovery links across key screens without exposing personal creator branding", () => {
    const wiredFiles = [
      "src/components/layout/SiteHeader.tsx",
      "src/components/layout/SiteFooter.tsx",
      "src/components/wall/GiftUnwrapModal.tsx",
      "src/app/auth/AuthClient.tsx",
      "src/components/dashboard/DashboardClient.tsx",
    ];

    for (const relPath of wiredFiles) {
      const content = fs.readFileSync(path.join(ROOT, relPath), "utf8");
      expect(content, `Expected /help link in ${relPath}`).toContain("/help");
    }

    for (const helpFile of [
      "src/app/help/page.tsx",
      "src/app/help/HelpClient.tsx",
      "src/app/api/support/route.ts",
      "src/app/api/support/[ticketId]/route.ts",
      "src/components/support/SupportNotificationsBanner.tsx",
    ]) {
      const content = fs.readFileSync(path.join(ROOT, helpFile), "utf8");
      expect(content.toLowerCase()).not.toContain("teja");
      expect(content.toLowerCase()).not.toContain("buymeacoffee");
    }

    for (const consumerFile of [
      "src/components/dashboard/DashboardClient.tsx",
      "src/app/help/HelpClient.tsx",
      "src/components/wall/WallExperience.tsx",
    ]) {
      const content = fs.readFileSync(path.join(ROOT, consumerFile), "utf8");
      expect(content).toContain("SupportNotificationsBanner");
    }
  });

  it("enforces verified-email and requester ownership checks for in-app notifications", () => {
    const sampleTicket = {
      requester_user_id: "user-guest-111",
      contact_email: "alice@gmail.com",
    };

    // Creator (even Guest) can access their own ticket via requester_user_id
    expect(
      canUserAccessSupportTicket(
        { id: "user-guest-111", is_anonymous: true },
        sampleTicket
      )
    ).toBe(true);

    // Unrelated user cannot access it
    expect(
      canUserAccessSupportTicket(
        { id: "user-other-222", is_anonymous: false, email: "other@gmail.com", email_confirmed_at: "2026-12-18T00:00:00Z" },
        sampleTicket
      )
    ).toBe(false);

    // Unverified account claiming alice@gmail.com MUST NOT access the ticket
    expect(
      hasVerifiedEmailAccess({
        id: "user-unverified-333",
        is_anonymous: false,
        email: "alice@gmail.com",
        email_confirmed_at: null,
        confirmed_at: null,
      })
    ).toBe(false);
    expect(
      canUserAccessSupportTicket(
        {
          id: "user-unverified-333",
          is_anonymous: false,
          email: "alice@gmail.com",
          email_confirmed_at: null,
        },
        sampleTicket
      )
    ).toBe(false);

    // Google OAuth or confirmed email user DOES access their recovered wall ticket
    expect(
      canUserAccessSupportTicket(
        {
          id: "user-google-444",
          is_anonymous: false,
          email: "Alice@gmail.com",
          app_metadata: { provider: "google" },
        },
        sampleTicket
      )
    ).toBe(true);
  });

  it("maps support rows to safe notification DTOs and validates 0006_support_notifications.sql", () => {
    const row: SupportTicketRow = {
      id: "094202d5-bb8a-4434-af2a-6cac5875f042",
      issue_type: "signin_issue",
      wall_slug: "SQpV4fHgVLW76L4eFeULXUcbcwrojb_-",
      wall_url: "https://decomywall.mylittlepet.in/w/SQpV4fHgVLW76L4eFeULXUcbcwrojb_-",
      contact_email: "alice@gmail.com",
      message: "I am not able to see my friends wishes for me on my wall.",
      requester_user_id: "75f119fd-f725-4455-ab08-a83eb0777e1d",
      status: "resolved",
      resolution_note: "Your wall Jack has been linked to your Google account.",
      created_at: "2026-12-17T17:26:15.000Z",
      updated_at: "2026-12-18T06:55:00.000Z",
      resolved_at: "2026-12-18T06:55:00.000Z",
      user_dismissed_at: null,
    };

    const dto = toSupportTicketDTO(row);
    expect(dto.shortRef).toBe("094202D5");
    expect(dto.wallSlug).toBe("SQpV4fHgVLW76L4eFeULXUcbcwrojb_-");
    expect(dto.wallUrl).toBe("/w/SQpV4fHgVLW76L4eFeULXUcbcwrojb_-");
    expect(dto.dismissed).toBe(false);
    expect(dto.resolutionNote).toBe(
      "Your wall Jack has been linked to your Google account."
    );
    expect(
      getDefaultSupportStatusMessage("recover_wall", "resolved", "Abc123456")
    ).toContain("linked");

    const migrationV6 = path.join(
      ROOT,
      "supabase",
      "migrations",
      "0006_support_notifications.sql"
    );
    expect(fs.existsSync(migrationV6)).toBe(true);
    const sqlV6 = fs.readFileSync(migrationV6, "utf8");
    expect(sqlV6).toMatch(/resolution_note/i);
    expect(sqlV6).toMatch(/resolved_at/i);
    expect(sqlV6).toMatch(/user_dismissed_at/i);
    expect(sqlV6).toMatch(/trg_support_requests_resolved_at/i);
    expect(sqlV6).not.toMatch(/create\s+policy/i);
  });
});
