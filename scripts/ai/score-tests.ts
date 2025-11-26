import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const CANDIDATES_DIR = "ai-tests/candidates";
const OUTPUT_FILE = "ai-tests/scores.json";
const RUNS = 4;

interface TestScore {
  file: string;
  passes: number;
  fails: number;
  flakeRate: number;
  avgDurationMs: number;
}

function runTest(file: string): { pass: boolean; durationMs: number } {
  const start = Date.now();
  try {
    execSync(`npx playwright test ${file} --reporter=line`, {
      stdio: "pipe",
      timeout: 45000,
    });
    return { pass: true, durationMs: Date.now() - start };
  } catch {
    return { pass: false, durationMs: Date.now() - start };
  }
}

async function main() {
  const files = fs.readdirSync(CANDIDATES_DIR)
    .filter(f => f.endsWith(".spec.ts"));

  const results: TestScore[] = [];

  for (const file of files) {
    let passes = 0;
    let fails = 0;
    const durations: number[] = [];

    for (let i = 0; i < RUNS; i++) {
      const result = runTest(path.join(CANDIDATES_DIR, file));
      durations.push(result.durationMs);

      if (result.pass) passes++;
      else fails++;
    }

    const flakeRate = fails / RUNS;

    results.push({
      file,
      passes,
      fails,
      flakeRate,
      avgDurationMs: durations.reduce((a, b) => a + b, 0) / durations.length,
    });
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(results, null, 2));
  console.log(`Scores written to ${OUTPUT_FILE}`);
}

main();
