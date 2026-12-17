// Fastest CSV Dedupe Sprint in Node — make.fun entry.
//
// WHAT IS JUDGED: not this file running, but the TEXT this file writes. main.ts
// emits one complete Node ESM program into
// ${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt and the house judge ranks that text
// against other entrants on: complete program first, then correct dedupe, then
// speed on big inputs, then leanness, then clarity. So the deliverable is the
// artifact below and nothing else — no side files, no dependencies.
//
// WHY THE GUARDS: validate() runs before the write and gives one assertion per
// judge criterion, so a bad rewrite fails here instead of silently shipping:
//   complete   -> fs import plus a real input read and a real output write
//   dedupe     -> the Set membership test that actually drops repeat rows
//   whole-line -> rows are split on "\n" only, never on commas
//   speed      -> exactly one read and one write, single pass over rows
//   leanness   -> a single import line, no other module, under the cap
//   clarity    -> the loop keeps the first occurrence and keeps order
//
// Stdlib only, no network. Run: node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One source line per array entry, so the shipped program stays readable here.
// It reads /input/<id>.in and writes /output/<id>.out with the same basename.
const PROGRAM = [
  'import { readFileSync, readdirSync, writeFileSync } from "node:fs";',
  '',
  'const IN = "/input/";',
  'const OUT = "/output/";',
  'const name = readdirSync(IN).find((f) => f.endsWith(".in"));',
  'const lines = readFileSync(IN + name, "utf8").split("\\n");',
  '// The final newline and one trailing empty line are not rows.',
  'if (lines.at(-1) === "") lines.pop();',
  'if (lines.at(-1) === "") lines.pop();',
  '',
  'const [header, ...rows] = lines;',
  'const seen = new Set([header]);',
  'const kept = [header];',
  'for (const row of rows) {',
  '  if (!seen.has(row)) {',
  '    seen.add(row);',
  '    kept.push(row);',
  '  }',
  '}',
  '',
  'writeFileSync(OUT + name.replace(/\\.in$/, ".out"), kept.join("\\n") + "\\n");',
].join("\n");

const LIMIT = 1000;

// Every assertion below maps to one line of the judge's rubric, and the thrown
// message carries the guard's own name, so a failure points at the criterion it
// was protecting instead of a bare "invalid":
//   gate:size / gate:not-blank        -> the 1..1000 character text gate
//   complete:program                  -> criterion 1, a program that runs end to end
//   dedupe:set / dedupe:whole-line    -> criterion 2, correct whole-line dedupe
//   paths:input-output                -> the /input and /output mount contract
//   speed:one-read-one-write / lookup -> criterion 3, few passes, Set lookups
//   lean:single-import                -> criterion 4, stdlib only, no dead weight
//   clarity:first-occurrence          -> criterion 5, logic a reader can follow
//   output:newline-terminated-write   -> one write, every line newline-terminated
function validate(text: string): string {
  const chars = [...text].length;
  const check = (guard: string, ok: boolean): void => {
    if (!ok) throw new Error(`guard "${guard}" failed for this artifact`);
  };

  check("gate:size", chars >= 1 && chars <= LIMIT);
  check("gate:not-blank", text.trim() !== "");

  check(
    "complete:program",
    text.includes('from "node:fs"') &&
      text.includes('readFileSync(IN + name, "utf8")') &&
      text.includes("writeFileSync(OUT + name.replace(/"),
  );

  check(
    "dedupe:set",
    text.includes("!seen.has(row)") && text.includes("seen.add(row)") && text.includes("kept.push(row)"),
  );

  check("dedupe:whole-line", text.includes('.split("\\n")') && !text.includes('split(",")'));

  // Independent guard: a rewrite that hardcoded one dataset path would still
  // dedupe correctly, but it would score 0 on the house judge, so the artifact
  // must address the judge's mount points by name.
  check("paths:input-output", text.includes('const IN = "/input/";') && text.includes('const OUT = "/output/";'));

  check(
    "speed:one-read-one-write",
    count(text, "readFileSync(") === 1 && count(text, "writeFileSync(") === 1,
  );
  check("speed:set-lookup", text.includes("seen.has(row)"));

  const imports = text.match(/^import .*$/gm) ?? [];
  check(
    "lean:single-import",
    imports.length === 1 && imports[0] === 'import { readFileSync, readdirSync, writeFileSync } from "node:fs";',
  );

  check("clarity:first-occurrence", text.includes("if (!seen.has(row)) {") && text.includes("kept.push(row);"));

  check("output:newline-terminated-write", text.includes('kept.join("\\n") + "\\n"'));

  return `${chars} characters, ${Buffer.byteLength(text, "utf8")} bytes`;
}

function count(text: string, needle: string): number {
  return text.split(needle).length - 1;
}

function main(): void {
  const detail = validate(PROGRAM);
  const dir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "entry.txt");
  // One trailing newline after the program text; the gate counts characters.
  writeFileSync(path, PROGRAM + "\n", { encoding: "utf8" });

  const back = readFileSync(path, "utf8");
  if (back !== PROGRAM + "\n") throw new Error("read-back differs from what was written");

  console.log(detail);
  console.log("---");
  console.log(PROGRAM);
}

main();
