import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");

const SCAN_DIRS = ["src", "public", "supabase", "docs"];
const SCAN_FILES = ["README.md", ".env.example"];

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".css",
  ".scss",
  ".html",
  ".svg",
  ".sql",
  ".md",
  ".json",
  ".toml",
  ".txt",
  ".yml",
  ".yaml",
]);

// Matches all pictographic Unicode emojis (including hearts, sparkles, lanterns,
// flags, keycap sequences, and emoji-presentation copyright/trademark marks),
// while allowing standard non-emoji text characters such as digits, dashes,
// bullets, arrows, and plain text copyright symbols.
const EMOJI_PATTERN =
  /(?:[\u00A9\u00AE\u2122]\uFE0F|(?!\u00A9|\u00AE|\u2122)\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u20E3)/gu;

function collectFiles(targetPath: string, results: string[]): void {
  if (!fs.existsSync(targetPath)) {
    return;
  }
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    results.push(targetPath);
    return;
  }
  if (!stat.isDirectory()) {
    return;
  }

  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === ".next" ||
      entry.name === ".git"
    ) {
      continue;
    }
    const fullPath = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, results);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (TEXT_EXTENSIONS.has(ext) || entry.name === ".env.example") {
        results.push(fullPath);
      }
    }
  }
}

interface EmojiFinding {
  file: string;
  line: number;
  column: number;
  codePoints: string;
  excerpt: string;
}

function findEmojisInFile(filePath: string): EmojiFinding[] {
  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);
  const findings: EmojiFinding[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    EMOJI_PATTERN.lastIndex = 0;
    let match: RegExpExecArray | null = EMOJI_PATTERN.exec(line);
    while (match !== null) {
      const matched = match[0];
      const codePoints = Array.from(matched)
        .map((ch) => `U+${ch.codePointAt(0)?.toString(16).toUpperCase()}`)
        .join(" ");
      findings.push({
        file: path.relative(ROOT, filePath),
        line: i + 1,
        column: match.index + 1,
        codePoints,
        excerpt: line.trim().slice(0, 120),
      });
      match = EMOJI_PATTERN.exec(line);
    }
  }

  return findings;
}

describe("No-Emoji Policy", () => {
  it("contains zero Unicode emoji characters across src/, public/, supabase/, docs/, README.md, and .env.example", () => {
    const filesToScan: string[] = [];

    for (const dir of SCAN_DIRS) {
      collectFiles(path.join(ROOT, dir), filesToScan);
    }
    for (const file of SCAN_FILES) {
      collectFiles(path.join(ROOT, file), filesToScan);
    }

    expect(filesToScan.length).toBeGreaterThan(0);

    const allFindings: EmojiFinding[] = [];
    for (const filePath of filesToScan) {
      allFindings.push(...findEmojisInFile(filePath));
    }

    if (allFindings.length > 0) {
      const summary = allFindings
        .map(
          (f) => `${f.file}:${f.line}:${f.column} (${f.codePoints}) -> ${f.excerpt}`
        )
        .join("\n");
      expect.fail(
        `Found ${allFindings.length} prohibited Unicode emoji character(s):\n${summary}`
      );
    }

    expect(allFindings).toHaveLength(0);
  });
});
