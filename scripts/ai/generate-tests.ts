console.log("🟣 TOP OF FILE reached");
process.on("unhandledRejection", (e) => console.error("UNHANDLED REJECTION", e));
process.on("uncaughtException", (e) => console.error("UNCAUGHT EXCEPTION", e));

import "dotenv/config";
import fs from "fs";
import path from "path";
import { globSync } from "glob";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const MAX_CONTEXT_FILES = Number(process.env.AI_MAX_CONTEXT_FILES || 8);

console.log("🟣 generate-tests.ts starting...");
console.log("🔑 key loaded?", !!process.env.OPENAI_API_KEY);
console.log("🤖 model:", MODEL);

const CANDIDATES_DIR = path.resolve("ai-tests/candidates");
const PROMPT_TEMPLATE_PATH = path.resolve("scripts/ai/prompt-template.txt");

// Curated context globs (matches your repo)
const CONTEXT_GLOBS = [
  "tests/e2e/**/*.spec.ts",
  "tests/api/**/*.spec.ts",
  "tests/pageObjects/**/*.ts",
];

function readFileSafe(file: string) {
  return fs.readFileSync(file, "utf8");
}

function gatherContext(): string {
  const files = CONTEXT_GLOBS.flatMap((pattern) => globSync(pattern));
  const sampled = files.slice(0, MAX_CONTEXT_FILES);

  if (sampled.length === 0) {
    console.warn("⚠️ No context files found. Check CONTEXT_GLOBS.");
  } else {
    console.log("🟣 context files used:", sampled);
  }

  const chunks = sampled.map((f) => {
    const content = readFileSafe(f);
    return `\n--- FILE: ${f} ---\n${content}\n`;
  });

  return chunks.join("\n");
}

function buildPrompt(options: {
  context: string;
  targets: string[];
  numTests: number;
}) {
  const template = readFileSafe(PROMPT_TEMPLATE_PATH);

  return template
    .replace("{{CONTEXT}}", options.context)
    .replace("{{TARGETS}}", options.targets.join("\n"))
    .replace("{{NUM_TESTS}}", String(options.numTests));
}

async function main() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Missing OPENAI_API_KEY");
  }

  const targets = [
    "GET /api/products",
    "POST /api/checkout",
    "GET /api/orders/{id}",
  ];

  const context = gatherContext();
  console.log("🟣 context length:", context.length);

  const prompt = buildPrompt({ context, targets, numTests: 3 });

  console.log("🟣 about to call OpenAI...");

  const resp = await openai.responses.create({
    model: MODEL,
    input: prompt,
    temperature: 0.2,
  });

  // Prefer helper if present
  let code: string | undefined = (resp as any).output_text?.trim();

  // Robust fallback across SDK versions + union types
  if (!code) {
    const outputItems = (resp as any).output ?? [];
    code = outputItems
      .flatMap((o: any) =>
        "content" in o && Array.isArray(o.content) ? o.content : []
      )
      .map((c: any) =>
        c.type === "output_text" ? c.text : c.text ?? ""
      )
      .join("")
      .trim();
  }

  if (!code) throw new Error("LLM returned empty output");

  // Simple validity check for Playwright test file
  if (!code.includes("@playwright/test")) {
    throw new Error(
      "Generated output does not look like a Playwright spec."
    );
  }

  fs.mkdirSync(CANDIDATES_DIR, { recursive: true });

  const outPath = path.join(
    CANDIDATES_DIR,
    `ai-test-${Date.now()}.spec.ts`
  );

  fs.writeFileSync(outPath, code);
  console.log(`✅ AI test generated: ${outPath}`);
}

main().catch((err) => {
  console.error("AI generation failed:", err);
  process.exit(1);
});
