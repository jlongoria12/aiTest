import "dotenv/config";
import OpenAI from "openai";

async function main() {
  console.log("🟣 ping starting...");
  console.log("🔑 key loaded?", !!process.env.OPENAI_API_KEY);

  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  console.log("🤖 model:", model);
  console.log("🟣 calling OpenAI...");

  const resp = await openai.responses.create({
    model,
    input: "Say pong only.",
    temperature: 0,
  });

  console.log("🟢 TEXT:", resp.output_text);
}

// IMPORTANT: this promise chain keeps the process alive AND prints errors
main()
  .then(() => console.log("✅ ping done"))
  .catch((e) => {
    console.error("🔴 ping failed:", e);
    process.exitCode = 1;
  });
