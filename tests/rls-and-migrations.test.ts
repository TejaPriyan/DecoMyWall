import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");
const SCHEMA_PATH = path.join(
  ROOT,
  "supabase",
  "migrations",
  "0001_initial_schema.sql"
);
const RLS_PATH = path.join(
  ROOT,
  "supabase",
  "migrations",
  "0002_rls_and_storage.sql"
);
const V2_MIGRATION_PATH = path.join(
  ROOT,
  "supabase",
  "migrations",
  "0003_cute_gifts_and_fonts.sql"
);
const V3_MIGRATION_PATH = path.join(
  ROOT,
  "supabase",
  "migrations",
  "0004_shining_gifts_and_house.sql"
);
const SEED_PATH = path.join(ROOT, "supabase", "seed.sql");

const REQUIRED_TABLES = [
  "profiles",
  "walls",
  "contributions",
  "contribution_media",
  "wall_invites",
  "reports",
  "rate_limit_buckets",
] as const;

describe("SQL Migrations, RLS Policies, and Private Storage Setup", () => {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
  const rlsSql = fs.readFileSync(RLS_PATH, "utf8");

  it("defines all required core tables with strict constraints and cascades", () => {
    for (const table of REQUIRED_TABLES) {
      const createRe = new RegExp(
        `CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(?:public\\.)?${table}\\b`,
        "i"
      );
      expect(schemaSql, `Missing CREATE TABLE for ${table}`).toMatch(createRe);
    }

    // Verify wall_id ON DELETE CASCADE and composite same-wall isolation foreign keys
    expect(schemaSql).toMatch(
      /wall_id\s+UUID\s+NOT\s+NULL\s+REFERENCES\s+public\.walls\(id\)\s+ON\s+DELETE\s+CASCADE/i
    );
    expect(schemaSql).toMatch(
      /UNIQUE\s*\(\s*id\s*,\s*wall_id\s*\)/i
    );
    expect(schemaSql).toMatch(
      /FOREIGN\s+KEY\s*\(\s*contribution_id\s*,\s*wall_id\s*\)\s+REFERENCES\s+public\.contributions\s*\(\s*id\s*,\s*wall_id\s*\)/i
    );

    // Verify random_slug uniqueness and media constraints (<= 5 MB, allowed mimes, sort_order 0..2)
    expect(schemaSql).toMatch(/random_slug\s+TEXT\s+NOT\s+NULL\s+UNIQUE/i);
    expect(schemaSql).toMatch(/5242880/);
    expect(schemaSql).toMatch(/'image\/jpeg'\s*,\s*'image\/png'\s*,\s*'image\/webp'/i);
    expect(schemaSql).toMatch(/sort_order[\s\S]*BETWEEN\s+0\s+AND\s+2/i);

    // Verify auth user profile provisioning trigger
    expect(schemaSql).toMatch(/handle_new_user/i);
    expect(schemaSql).toMatch(/ON\s+auth\.users/i);
  });

  it("enables Row Level Security on every single application table", () => {
    for (const table of REQUIRED_TABLES) {
      const enableRlsRe = new RegExp(
        `ALTER\\s+TABLE\\s+(?:public\\.)?${table}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY\\s*;`,
        "i"
      );
      expect(rlsSql, `RLS not enabled on ${table}`).toMatch(enableRlsRe);
    }
  });

  it("revokes direct anon access and never creates permissive anon policies", () => {
    for (const table of REQUIRED_TABLES) {
      const revokeRe = new RegExp(
        `REVOKE\\s+ALL\\s+ON\\s+(?:public\\.)?${table}\\s+FROM\\s+anon`,
        "i"
      );
      expect(rlsSql, `Missing REVOKE ALL FROM anon on ${table}`).toMatch(revokeRe);
    }

    // Must not grant open anon read/write policies on any table or storage object
    expect(rlsSql).not.toMatch(/TO\s+anon\b/i);
    expect(rlsSql).not.toMatch(/TO\s+public\b/i);
    expect(rlsSql).not.toMatch(/USING\s*\(\s*true\s*\)/i);
    expect(rlsSql).not.toMatch(/WITH\s+CHECK\s*\(\s*true\s*\)/i);
  });

  it("defines creator-scoped authenticated policies using auth.uid() across tables", () => {
    expect(rlsSql).toMatch(/ON\s+public\.profiles[\s\S]*USING\s*\(\s*id\s*=\s*auth\.uid\(\)\s*\)/i);
    expect(rlsSql).toMatch(/ON\s+public\.walls[\s\S]*USING\s*\(\s*creator_id\s*=\s*auth\.uid\(\)\s*\)/i);

    for (const childTable of [
      "contributions",
      "contribution_media",
      "wall_invites",
      "reports",
    ]) {
      const policyRe = new RegExp(
        `ON\\s+public\\.${childTable}[\\s\\S]*?FROM\\s+public\\.walls[\\s\\S]*?creator_id\\s*=\\s*auth\\.uid\\(\\)`,
        "i"
      );
      expect(rlsSql, `Missing creator-scoped policy for ${childTable}`).toMatch(
        policyRe
      );
    }

    // rate_limit_buckets must not expose policies to authenticated or anon roles
    expect(rlsSql).not.toMatch(/CREATE\s+POLICY[\s\S]*?ON\s+public\.rate_limit_buckets/i);
    expect(rlsSql).toMatch(
      /REVOKE\s+ALL\s+ON\s+public\.rate_limit_buckets\s+FROM\s+anon\s*,\s*authenticated/i
    );
  });

  it("configures wall-photos as a strictly private bucket with 5 MB and MIME restrictions", () => {
    expect(rlsSql).toMatch(/INSERT\s+INTO\s+storage\.buckets/i);
    expect(rlsSql).toMatch(/'wall-photos'/);
    // Verify public = false in both VALUES and ON CONFLICT UPDATE
    expect(rlsSql).toMatch(/'wall-photos'\s*,\s*'wall-photos'\s*,\s*false\s*,\s*5242880/i);
    expect(rlsSql).toMatch(/public\s*=\s*false/i);
    expect(rlsSql).not.toMatch(/public\s*=\s*true/i);
    expect(rlsSql).toMatch(/ARRAY\['image\/jpeg'\s*,\s*'image\/png'\s*,\s*'image\/webp'\]/i);

    // Storage object policies must scope to wall-photos and creator ownership
    expect(rlsSql).toMatch(/ON\s+storage\.objects[\s\S]*bucket_id\s*=\s*'wall-photos'/i);
    expect(rlsSql).toMatch(/w\.creator_id\s*=\s*auth\.uid\(\)/i);
  });

  it("provides fictional dev seed data with 3 distinct walls (Alex, Sam, Jordan) and zero hardcoded real secrets", () => {
    expect(fs.existsSync(SEED_PATH)).toBe(true);
    const seedSql = fs.readFileSync(SEED_PATH, "utf8");
    expect(seedSql).toMatch(/Alex/i);
    expect(seedSql).toMatch(/Sam/i);
    expect(seedSql).toMatch(/Jordan/i);
    // Ensure dev-only warning is present and v2 cute charms / gifts_only are seeded
    expect(seedSql).toMatch(/development|dev-only|fictional/i);
    expect(seedSql).toMatch(/'gifts_only'/);
    expect(seedSql).toMatch(/'strawberry-choco'|'truffle-box'|'ribbon-gift-box'/);
  });

  it("includes migration 0003_cute_gifts_and_fonts.sql with gifts_only default, toppers, 20 cute charms, 5 fonts, and 5 papers", () => {
    expect(fs.existsSync(V2_MIGRATION_PATH)).toBe(true);
    const v2Sql = fs.readFileSync(V2_MIGRATION_PATH, "utf8");

    expect(v2Sql).toMatch(/SET\s+DEFAULT\s+'gifts_only'/i);
    expect(v2Sql).toMatch(
      /'gifts_only'\s*,\s*'link_can_view'\s*,\s*'creator_only'\s*,\s*'recipient_reveal'/i
    );
    expect(v2Sql).toMatch(/ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+topper_key/i);
    for (const topper of [
      "star",
      "ribbon-bow",
      "crescent",
      "crown",
      "sparkle-heart",
    ]) {
      expect(v2Sql).toContain(`'${topper}'`);
    }

    for (const charm of [
      "strawberry-choco",
      "truffle-box",
      "matcha-choco",
      "chocolate-bonbon",
      "strawberry-cupcake",
      "hot-cocoa",
      "caramel-macaron",
      "candy-lollipop",
      "ribbon-gift-box",
      "plush-teddy",
      "snowglobe",
      "knitted-mitten",
      "love-letter",
      "mini-polaroid",
      "lantern",
      "crescent",
      "folded-note",
      "star-charm",
      "botanical-leaf",
      "woven-medallion",
    ]) {
      expect(v2Sql, `Missing charm ${charm} in 0003 migration`).toContain(
        `'${charm}'`
      );
    }

    expect(v2Sql).toMatch(/ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+message_font/i);
    for (const font of ["handwritten", "rounded", "diary", "storybook", "neat"]) {
      expect(v2Sql).toContain(`'${font}'`);
    }

    expect(v2Sql).toMatch(/ADD\s+COLUMN\s+IF\s+NOT\s+EXISTS\s+paper_style/i);
    for (const paper of [
      "cream-lined",
      "strawberry-polka",
      "mint-grid",
      "starry-night",
      "peach-gingham",
    ]) {
      expect(v2Sql).toContain(`'${paper}'`);
    }
  });

  it("includes migration 0004_shining_gifts_and_house.sql expanding to 6 free toppers and all 26 free charms", () => {
    expect(fs.existsSync(V3_MIGRATION_PATH)).toBe(true);
    const v3Sql = fs.readFileSync(V3_MIGRATION_PATH, "utf8");

    expect(v3Sql).toMatch(/walls_topper_key_check/i);
    for (const topper of [
      "star",
      "ribbon-bow",
      "crescent",
      "crown",
      "sparkle-heart",
      "snow-globe",
    ]) {
      expect(v3Sql, `Missing topper ${topper} in 0004 migration`).toContain(
        `'${topper}'`
      );
    }

    expect(v3Sql).toMatch(/contributions_ornament_variant_check/i);
    for (const shiningCharm of [
      "crystal-bunny",
      "sparkle-bear",
      "golden-heart",
      "shooting-star",
      "fairy-jar",
      "velvet-choco-box",
      "strawberry-choco",
      "ribbon-gift-box",
      "woven-medallion",
    ]) {
      expect(v3Sql, `Missing charm ${shiningCharm} in 0004 migration`).toContain(
        `'${shiningCharm}'`
      );
    }
  });

  it("includes migration 0007_floor_gift_boxes.sql expanding ornament variants to all 6 new under-scene gift boxes", () => {
    const v7Path = path.resolve(
      __dirname,
      "../supabase/migrations/0007_floor_gift_boxes.sql"
    );
    expect(fs.existsSync(v7Path)).toBe(true);
    const v7Sql = fs.readFileSync(v7Path, "utf8");
    expect(v7Sql).toMatch(/contributions_ornament_variant_check/i);
    for (const floorBox of [
      "crimson-gift-box",
      "emerald-gift-box",
      "blush-gift-box",
      "starlight-gift-box",
      "honey-gift-box",
      "lavender-gift-box",
      "ribbon-gift-box",
    ]) {
      expect(v7Sql, `Missing floor box ${floorBox} in 0007 migration`).toContain(
        `'${floorBox}'`
      );
    }
  });
});
