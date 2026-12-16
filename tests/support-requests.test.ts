import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createSupportRequestSchema,
  DEFAULT_RECOVER_WALL_MESSAGE,
  extractWallSlugFromInput,
  SUPPORT_ISSUE_OPTIONS,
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
    ]) {
      const content = fs.readFileSync(path.join(ROOT, helpFile), "utf8");
      expect(content.toLowerCase()).not.toContain("teja");
      expect(content.toLowerCase()).not.toContain("buymeacoffee");
    }
  });
});
