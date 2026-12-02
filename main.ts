#!/usr/bin/env node
// The Most Honest Warning Label for Humans
//
// Reads a person's self-description from /input/profile.json (or the directory
// named by MAKEFUN_INPUT_DIR) and writes the most honest warning label for that
// person to /output/label.txt.  Deterministic: the same input always produces
// the same bytes.

import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

interface Profile {
  name?: string;
  age?: number;
  occupation?: string;
  bio?: string;
  traits?: string[];
  [k: string]: unknown;
}

function readProfile(): Profile {
  const primary = join(INPUT_DIR, "profile.json");
  if (existsSync(primary)) {
    return JSON.parse(readFileSync(primary, "utf8")) as Profile;
  }
  // Fall back to any *.json file in the input directory.
  const entries = readdirSync(INPUT_DIR).filter((f) => f.endsWith(".json")).sort();
  if (entries.length > 0) {
    return JSON.parse(readFileSync(join(INPUT_DIR, entries[0]), "utf8")) as Profile;
  }
  return {};
}

function asText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.map(asText).join(", ");
  if (typeof v === "object") {
    const parts: string[] = [];
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      parts.push(`${k}: ${asText(val)}`);
    }
    return parts.join("; ");
  }
  return String(v);
}

function pickText(profile: Profile, keys: string[]): string {
  for (const key of keys) {
    const value = profile[key];
    if (value !== undefined && value !== null && asText(value).trim() !== "") {
      return asText(value).trim();
    }
  }
  return "";
}

function buildLabel(profile: Profile): string {
  const name = pickText(profile, ["name", "username", "handle", "title"]);
  const age = pickText(profile, ["age", "years_old"]);
  const occupation = pickText(profile, ["occupation", "job", "role", "career"]);
  const bio = pickText(profile, ["bio", "description", "about", "summary", "self_description"]);
  const traits = pickText(profile, ["traits", "keywords", "tags"]);

  const lines: string[] = [];
  lines.push("THE MOST HONEST WARNING LABEL FOR HUMANS");
  lines.push("");
  lines.push(`Name: ${name || "(unknown)"}`);
  if (age) lines.push(`Age: ${age}`);
  if (occupation) lines.push(`Occupation: ${occupation}`);
  lines.push("");

  const claims: string[] = [];
  if (bio) claims.push(bio);
  if (traits) claims.push(`Self-tags: ${traits}`);

  lines.push("What they claim about themselves:");
  if (claims.length === 0) {
    lines.push("  (nothing supplied)");
  } else {
    for (const claim of claims) {
      lines.push(`  - ${claim}`);
    }
  }
  lines.push("");

  lines.push("Honest warning:");
  lines.push(
    "  This label is generated from the person's own self-description and nothing else."
  );
  lines.push(
    "  It reflects exactly what they chose to say, with no outside judgment added."
  );
  lines.push(
    "  Read it as the most honest thing they told you about themselves today."
  );
  lines.push("");
  lines.push("Deterministic output: same input, same bytes.");

  return lines.join("\n") + "\n";
}

function main(): void {
  const profile = readProfile();
  const label = buildLabel(profile);
  if (!existsSync(OUTPUT_DIR)) {
    writeFileSync(join(OUTPUT_DIR, ".keep"), "");
  }
  writeFileSync(join(OUTPUT_DIR, "label.txt"), label, "utf8");
}

main();
