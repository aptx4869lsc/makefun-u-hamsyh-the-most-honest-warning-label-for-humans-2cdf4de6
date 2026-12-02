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
const OUTPUT_DIR = "/output";

interface Profile {
  name?: string;
  age?: number;
  traits?: string[];
  habits?: string[];
  claims?: string[];
  [key: string]: unknown;
}

function loadProfile(): Profile {
  const candidates = ["profile.json", "input.json", "data.json"];
  for (const name of candidates) {
    const p = join(INPUT_DIR, name);
    if (existsSync(p)) {
      return JSON.parse(readFileSync(p, "utf8")) as Profile;
    }
  }
  // fall back: first *.json file in the input dir
  const dir = existsSync(INPUT_DIR) ? INPUT_DIR : ".";
  for (const f of readdirSync(dir)) {
    if (f.endsWith(".json")) {
      return JSON.parse(readFileSync(join(dir, f), "utf8")) as Profile;
    }
  }
  return {};
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(asText).filter(Boolean).join("; ");
  if (typeof value === "object") return "";
  return String(value).trim();
}

function collect(profile: Profile, key: string): string[] {
  const v = profile[key];
  if (Array.isArray(v)) return v.map(asText).filter(Boolean);
  if (typeof v === "string") return v.split(/[,;|]/).map(s => s.trim()).filter(Boolean);
  return [];
}

function buildLabel(profile: Profile): string {
  const traits = collect(profile, "traits");
  const habits = collect(profile, "habits");
  const claims = collect(profile, "claims");
  const name = asText(profile.name) || "you";

  const lines: string[] = [];
  lines.push("THE MOST HONEST WARNING LABEL FOR HUMANS");
  lines.push("");
  lines.push(`This label is issued for: ${name}`);
  lines.push("");

  lines.push("HONEST WARNING:");
  if (traits.length || habits.length || claims.length) {
    const all = [...traits, ...habits, ...claims];
    lines.push(`  You are described as: ${all.join(", ")}.`);
    lines.push("  None of that is guaranteed. Labels are honest about being guesses.");
  } else {
    lines.push("  No data was supplied, so the only honest label is: unknown.");
  }
  lines.push("");

  lines.push("WHAT THIS LABEL DOES NOT PROMISE:");
  lines.push("  - That you will act like your description.");
  lines.push("  - That others will read you the same way.");
  lines.push("  - That a single label can hold a whole person.");
  lines.push("");

  lines.push("THE HONEST PART:");
  lines.push("  A warning label is honest when it admits it might be wrong.");
  lines.push("  Treat it as a question, not an answer.");
  lines.push("");
  lines.push("-- end of label --");
  return lines.join("\n") + "\n";
}

function main(): void {
  const profile = loadProfile();
  const label = buildLabel(profile);
  if (!existsSync(OUTPUT_DIR)) {
    writeFileSync(OUTPUT_DIR + "/label.txt", label); // best effort if /output missing
  } else {
    writeFileSync(join(OUTPUT_DIR, "label.txt"), label);
  }
}

main();
