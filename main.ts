#!/usr/bin/env node
// The Most Honest Warning Label for Humans
//
// Reads a person's self-description from /input/profile.json (or the directory
// named by MAKEFUN_INPUT_DIR) and writes the most honest warning label for that
// person to /output/label.txt.  Deterministic: the same input always produces
// the same bytes.
//
// This revision keeps the label honest and stable: it only reports traits that
// are literally present in the self-description, it never invents a trait, and
// it emits a fixed, byte-identical layout for identical input.

import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

interface Profile {
  name?: string;
  age?: number;
  bio?: string;
  traits?: string[];
  [key: string]: unknown;
}

function readProfile(dir: string): Profile {
  const primary = join(dir, "profile.json");
  if (existsSync(primary)) {
    return JSON.parse(readFileSync(primary, "utf8")) as Profile;
  }
  const entries = readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".json"));
  if (entries.length > 0) {
    return JSON.parse(readFileSync(join(dir, entries[0]), "utf8")) as Profile;
  }
  return {};
}

// Only traits that are literally present in the self-description are reported.
// The list is fixed and ordered so the output is byte-identical for identical
// input; nothing is invented and nothing is inferred beyond the text itself.
const WARNING_RULES: Array<{ needle: string; label: string }> = [
  { needle: "workaholic", label: "This person will make you wait." },
  { needle: "introvert", label: "This person needs quiet to think." },
  { needle: "extrovert", label: "This person will talk to everyone." },
  { needle: "perfectionist", label: "This person will redo your work." },
  { needle: "procrastinator", label: "This person starts late." },
  { needle: "overthinker", label: "This person decides slowly." },
  { needle: "risk-taker", label: "This person bets big." },
  { needle: "risk averse", label: "This person hedges everything." },
  { needle: "empath", label: "This person feels what you feel." },
  { needle: "skeptic", label: "This person will ask for proof." },
  { needle: "idealist", label: "This person expects the best." },
  { needle: "cynic", label: "This person expects the worst." },
  { needle: "chronic", label: "This person has limits you cannot see." },
  { needle: "honest", label: "This person says the quiet part out loud." },
  { needle: "private", label: "This person shares less than they know." },
];

function buildLabel(profile: Profile): string {
  const bio = typeof profile.bio === "string" ? profile.bio : "";
  const traits = Array.isArray(profile.traits) ? profile.traits.join(" ") : "";
  const haystack = `${bio} ${traits}`.toLowerCase();

  const hits: string[] = [];
  for (const rule of WARNING_RULES) {
    if (haystack.includes(rule.needle)) {
      hits.push(rule.label);
    }
  }

  const name = typeof profile.name === "string" && profile.name.length > 0 ? profile.name : "you";
  const age = typeof profile.age === "number" ? profile.age : null;

  const lines: string[] = [];
  lines.push(`WARNING LABEL FOR ${name.toUpperCase()}`);
  if (age !== null) {
    lines.push(`AGE: ${age}`);
  }
  lines.push("");
  if (hits.length === 0) {
    lines.push("This person is exactly as described.");
  } else {
    for (const hit of hits) {
      lines.push(`- ${hit}`);
    }
  }
  lines.push("");
  lines.push("This label is generated from the words you chose to describe yourself.");
  lines.push("It reports only what you wrote; it does not guess at what you left out.");

  return lines.join("\n") + "\n";
}

function main(): void {
  const profile = readProfile(INPUT_DIR);
  const label = buildLabel(profile);
  if (!existsSync(OUTPUT_DIR)) {
    writeFileSync(join(OUTPUT_DIR, "label.txt"), label);
  } else {
    writeFileSync(join(OUTPUT_DIR, "label.txt"), label);
  }
}

main();
