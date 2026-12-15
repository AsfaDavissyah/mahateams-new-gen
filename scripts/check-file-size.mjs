#!/usr/bin/env node
// File-size budget enforcement — lihat docs/refactor/README.md § Budget Baris.
// Gagal kalau ada file melebihi budget dan tidak terdaftar di allowlist.

import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const SRC = join(ROOT, "src");
const ALLOWLIST = JSON.parse(
  readFileSync(join(import.meta.dirname, "file-size-allowlist.json"), "utf8")
);

// Budget per glob-ish pattern. Urutan penting: pola pertama yang match dipakai.
const BUDGETS = [
  { pattern: /^app\/.*\/page\.tsx$/, max: 120 },
  { pattern: /^app\/.*\/layout\.tsx$/, max: 80 },
  { pattern: /^app\/.*\/actions\.ts$/, max: 150 },
  { pattern: /^app\/.*-client\.tsx$/, max: 250 },
  { pattern: /^app\/.*\/_components\/.+\.tsx$/, max: 200 },
  { pattern: /^app\/api\/.+\/route\.ts$/, max: 150 },
  { pattern: /^data\/.+\.ts$/, max: 200 },
  { pattern: /^lib\/signals\/labels\.ts$/, max: 150 },
  { pattern: /^lib\/calendar\/dates\.ts$/, max: 60 },
  { pattern: /^lib\/attendance\/attendance-messages\.ts$/, max: 80 },
  { pattern: /^lib\/.+\.ts$/, max: 150 },
  { pattern: /^components\/shared\/.+\.tsx$/, max: 120 },
  { pattern: /^components\/ui\/.+\.tsx$/, max: 400 },
  { pattern: /^components\/.+\.tsx$/, max: 200 },
  { pattern: /^proxy\.ts$/, max: 80 },
];

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "generated") continue; // kode Prisma, bukan milik kita
      yield* walk(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      yield full;
    }
  }
}

const violations = [];
const counts = [];

for (const file of walk(SRC)) {
  const rel = relative(SRC, file).split(sep).join("/");
  const lines = readFileSync(file, "utf8").split("\n").length;
  const budget = BUDGETS.find((b) => b.pattern.test(rel));
  if (!budget) continue;
  counts.push({ rel, lines, max: budget.max });
  if (lines > budget.max && !ALLOWLIST.overrides.includes(rel)) {
    violations.push({ rel, lines, max: budget.max });
  }
}

if (process.argv.includes("--report")) {
  const over = counts
    .filter((c) => c.lines > c.max)
    .sort((a, b) => b.lines - b.max - (a.lines - a.max));
  console.log(`File over budget: ${over.length}`);
  for (const c of over) {
    console.log(`  ${c.lines}/${c.max}  ${c.rel}`);
  }
}

if (violations.length > 0) {
  console.error(`\n✗ ${violations.length} file melebihi budget:`);
  for (const v of violations.sort((a, b) => b.lines - a.lines)) {
    console.error(`  ${v.lines}/${v.max}  ${v.rel}`);
  }
  console.error("\nTambahkan ke scripts/file-size-allowlist.json, atau pecah filenya.");
  process.exit(1);
}

console.log(`✓ ${counts.length} file dalam budget`);
