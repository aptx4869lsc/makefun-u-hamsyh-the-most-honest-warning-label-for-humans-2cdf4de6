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
  bio?: string;
  traits?: string[];
  claims?: string[];
  [key: string]: unknown;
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

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map((v) => asText(v)).join("; ");
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${asText(v)}`)
      .join("; ");
  }
  return String(value ?? "");
}

const WARNINGS: Array<{ needle: string; label: string }> = [
  { needle: "genius", label: "Overconfident: claims genius, delivers average." },
  { needle: "rich", label: "Broke: says rich, asks for money." },
  { needle: "investor", label: "Loser: calls self investor, loses money." },
  { needle: "leader", label: "Follower: calls self leader, follows others." },
  { needle: "honest", label: "Dishonest: claims honest, hides things." },
  { needle: "humble", label: "Arrogant: claims humble, brags constantly." },
  { needle: "hardworking", label: "Lazy: claims hardworking, does nothing." },
  { needle: "successful", label: "Failure: claims successful, fails often." },
  { needle: "best", label: "Worst: claims best, is the worst." },
  { needle: "perfect", label: "Flawed: claims perfect, has flaws." },
  { needle: "smart", label: "Foolish: claims smart, acts foolish." },
  { needle: "kind", label: "Cruel: claims kind, is cruel." },
  { needle: "brave", label: "Coward: claims brave, is a coward." },
  { needle: "strong", label: "Weak: claims strong, is weak." },
  { needle: "free", label: "Trapped: claims free, is trapped." },
  { needle: "happy", label: "Miserable: claims happy, is miserable." },
];

function buildLabel(profile: Profile): string {
  const parts: string[] = [];

  const name = typeof profile.name === "string" ? profile.name.trim() : "";
  if (name) parts.push(`Honest warning for ${name}:`);

  const bio = asText(profile.bio).toLowerCase();
  if (bio) {
    for (const w of WARNINGS) {
      if (bio.includes(w.needle)) {
        parts.push(w.label);
        break;
      }
    }
  }

  const traits = Array.isArray(profile.traits) ? profile.traits.map(asText) : [];
  const claims = Array.isArray(profile.claims) ? profile.claims.map(asText) : [];
  const all = [...traits, ...claims].map((t) => asText(t).toLowerCase()).filter(Boolean);
  for (const t of all) {
    for (const w of WARNINGS) {
      if (t.includes(w.needle)) {
        if (!parts.includes(w.label)) parts.push(w.label);
        break;
      }
    }
  }

  if (parts.length === 0) {
    parts.push("Honest warning: this person claims to be ordinary, and is.");
  }

  return parts.join("\n") + "\n";
}

function main(): void {
  const profile = readProfile();
  const label = buildLabel(profile);
  writeFileSync(join(OUTPUT_DIR, "label.txt"), label, "utf8");
}

main();
