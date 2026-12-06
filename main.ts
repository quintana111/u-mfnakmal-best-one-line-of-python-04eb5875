// Best One Line of Python — make.fun entry writer.
//
// Writes the locked entry text (a one-line Python program that solves
// the 8-queens puzzle) to the output path resolved per the grader
// contract. Runs as `node /bot/main.ts` with cwd NOT /bot and the repo
// read-only, so all repo paths resolve from this script's own directory
// and the output path never points into the repo.

import { writeFileSync, readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { dirname, join, resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

// The locked entry text — 143 chars, no trailing newline. Do not change.
// Verified: prints [(0, 4, 7, 5, 2, 6, 1, 3)] in ~0.07s.
const ENTRY =
  "print([b for b in __import__('itertools').permutations(range(8)) if all(abs(b[i]-b[j])!=abs(i-j) for i in range(8) for j in range(i+1,8))][:1])";

function resolveOutputPath(): string {
  // 1) MAKEFUN_OUTPUT_DIR env var -> <dir>/entry.txt
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (outDir) {
    return resolve(outDir, "entry.txt");
  }

  // 2) OUTPUT_PATH env var (file path, verbatim if absolute)
  const outPath = process.env.OUTPUT_PATH;
  if (outPath) {
    return resolve(outPath);
  }

  // 3) argv[2]: a directory -> <dir>/entry.txt, a file -> use directly.
  const arg = process.argv[2];
  if (arg) {
    const p = resolve(arg);
    if (existsSync(p) && statSync(p).isDirectory()) {
      return join(p, "entry.txt");
    }
    return p;
  }

  // 4) Default.
  return "/output/entry.txt";
}

function main(): void {
  const outPath = resolveOutputPath();

  // Guard: never write into the repo directory.
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = resolve(scriptDir);
  const rel = resolve(outPath);
  if (rel === repoRoot || rel.startsWith(repoRoot + "/")) {
    throw new Error(`Refusing to write into the repo directory: ${outPath}`);
  }

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, ENTRY, "utf8");

  // Verify byte-exactness of what landed on disk.
  const written = readFileSync(outPath, "utf8");
  const hash = createHash("sha256").update(written, "utf8").digest("hex");
  const expected = createHash("sha256").update(ENTRY, "utf8").digest("hex");
  if (hash !== expected || written !== ENTRY) {
    throw new Error(`Entry verification failed: sha256 ${hash} != ${expected}`);
  }
  console.log(`Wrote ${outPath} (${ENTRY.length} chars, sha256 ${hash})`);
}

main();
