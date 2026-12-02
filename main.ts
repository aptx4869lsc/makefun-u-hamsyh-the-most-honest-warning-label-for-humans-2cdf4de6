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

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = '/output';

function readProfile(): Record<string, unknown> {
  const candidates = [join(inputDir, 'profile.json'), join(inputDir, 'input.json'), join(inputDir, 'data.json')];
  for (const p of candidates) {
    if (existsSync(p)) {
      try {
        return JSON.parse(readFileSync(p, 'utf8')) as Record<string, unknown>;
      } catch {
        // fall through to next candidate
      }
    }
  }
  return {};
}

function asText(v: unknown): string {
  if (typeof v === 'string') return v;
  if (v == null) return '';
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

// Traits that are only reported when literally present in the description.
const TRAITS: ReadonlyArray<{ key: string; label: string; needles: string[] }> = [
  { key: 'overconfident', label: 'Overconfident', needles: ['overconfident', 'too confident', 'always right', 'never wrong', 'know-it-all'] },
  { key: 'arrogant', label: 'Arrogant', needles: ['arrogant', 'smug', 'better than everyone', 'above others'] },
  { key: 'dishonest', label: 'Dishonest', needles: ['dishonest', 'liar', 'deceptive', 'manipulative', 'two-faced'] },
  { key: 'impulsive', label: 'Impulsive', needles: ['impulsive', 'act first think later', 'reckless', 'spontaneous'] },
  { key: 'lazy', label: 'Lazy', needles: ['lazy', 'procrastinator', 'unmotivated', 'avoid work'] },
  { key: 'jealous', label: 'Jealous', needles: ['jealous', 'envious', 'resentful'] },
  { key: 'selfish', label: 'Selfish', needles: ['selfish', 'self-centered', 'only cares about', 'self-interest'] },
  { key: 'anxious', label: 'Anxious', needles: ['anxious', 'worried', 'nervous', 'stressed'] },
  { key: 'narcissistic', label: 'Narcissistic', needles: ['narcissist', 'narcissistic', 'self-absorbed', 'needs attention'] },
  { key: 'argumentative', label: 'Argumentative', needles: ['argumentative', 'loves to argue', 'contrarian', 'combative'] },
];

function detectTraits(desc: string): string[] {
  const hay = norm(desc);
  const found: string[] = [];
  for (const t of TRAITS) {
    if (t.needles.some((n) => hay.includes(norm(n)))) found.push(t.label);
  }
  return found;
}

function buildLabel(profile: Record<string, unknown>): string {
  const name = asText(profile.name ?? profile.username ?? profile.handle ?? 'Anonymous');
  const desc = asText(profile.description ?? profile.bio ?? profile.about ?? profile.self_description ?? '');
  const traits = detectTraits(desc);

  const lines: string[] = [];
  lines.push('==================================================');
  lines.push('           MOST HONEST WARNING LABEL');
  lines.push('==================================================');
  lines.push('');
  lines.push(`Name: ${name}`);
  lines.push('');
  lines.push('Warning:');
  if (traits.length === 0) {
    lines.push('  No warning traits detected in self-description.');
  } else {
    for (const t of traits) lines.push(`  - ${t}`);
  }
  lines.push('');
  lines.push('This label reports only traits literally present in the');
  lines.push('self-description. No trait is inferred or invented.');
  lines.push('==================================================');
  return lines.join('\n') + '\n';
}

function main(): void {
  const profile = readProfile();
  const label = buildLabel(profile);
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'label.txt'), label, 'utf8');
}

main();
// revised in build pass 2: tightened output
