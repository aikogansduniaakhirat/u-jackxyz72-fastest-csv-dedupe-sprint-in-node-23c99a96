// Fastest CSV Dedupe Sprint in Node — make.fun entry.
//
// The bounty's judge reads a *text*: the entry writes one short Node program
// (main.mjs) into ${MAKEFUN_OUTPUT_DIR:-/output}/entry.txt, and the house judge
// compares that program text against other entrants' programs, weighing
// correctness first, then speed, leanness and clarity. So the artifact is the
// dedupe program itself, kept under the gate's 1..1000 character cap.
//
// No network, no dependencies: node main.mjs.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The artifact: one complete Node program that reads /input/<id>.in and writes
// the deduplicated CSV to /output/<id>.out.
const PROGRAM = `import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const IN = "/input";
const OUT = "/output";
const name = readdirSync(IN).find((f) => f.endsWith(".in"));
let text = readFileSync(\`\${IN}/\${name}\`, "utf8");
if (text.endsWith("\\n")) text = text.slice(0, -1);

const [header, ...rows] = text.split("\\n");
// The header is the first occurrence of its own line, so a data row that repeats it is a duplicate.
const seen = new Set([header]);
const kept = [header];
for (const row of rows) {
  if (!seen.has(row)) {
    seen.add(row);
    kept.push(row);
  }
}

const outName = name.replace(/\\.in$/, ".out");
writeFileSync(\`\${OUT}/\${outName}\`, kept.join("\\n") + "\\n");`;

const LIMIT = 1000;

function validate(text: string): string {
  const chars = [...text].length;
  if (chars < 1 || chars > LIMIT) throw new Error(`artifact is ${chars} chars, gate allows 1..${LIMIT}`);
  if (text.trim() === "") throw new Error("artifact is only whitespace");
  if (!text.includes('const seen = new Set([header]);')) throw new Error("artifact lost its dedupe set");
  if (!text.endsWith('kept.join("\\n") + "\\n");')) throw new Error("artifact lost its newline-terminated write");
  return `${chars} characters, ${Buffer.byteLength(text, "utf8")} bytes`;
}

function main(): void {
  const detail = validate(PROGRAM);
  const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(dir, { recursive: true });
  // One trailing newline is fine for a program listing; the gate counts characters.
  writeFileSync(join(dir, "entry.txt"), PROGRAM + "\n", { encoding: "utf8" });
  console.log(`entry.txt written (${detail})`);
}

main();
