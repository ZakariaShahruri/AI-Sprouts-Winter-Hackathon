/**
 * Renders replay fixture lines to public/audio/replay/<character>-<hash>.mp3
 * and writes manifest.json, so replay mode plays without the API.
 *
 *   node scripts/gen-replay-audio.ts [walt|maya|theo|generic ...]
 *
 * Needs OPENAI_API_KEY (loaded from .env.local). Existing files are skipped,
 * so a re-run only pays for new lines. Each new line is one API call.
 */
import { register } from "node:module";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "audio", "replay");

// Lets plain Node resolve the "@/..." imports used across lib/.
const hooks = `
export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    return next(${JSON.stringify(pathToFileURL(ROOT).href)} + "/" + specifier.slice(2) + ".ts", context);
  }
  return next(specifier, context);
}`;
register(`data:text/javascript,${encodeURIComponent(hooks)}`);

async function main(): Promise<void> {
  try {
    process.loadEnvFile(path.join(ROOT, ".env.local"));
  } catch {
    // Fall back to the real environment.
  }
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not set");

  const { default: OpenAI } = await import("openai");
  const { FIXTURES, FIXTURE_IDS } = await import("@/lib/fixtures/registry");
  const { cleanForSpeech, capForSpeech, replayKey } =
    await import("@/lib/voices");
  const { SPEECH_MODEL, VOICE_STYLES } = await import("@/lib/voice-styles");

  const asked = process.argv.slice(2);
  const ids = asked.length
    ? FIXTURE_IDS.filter((id) => asked.includes(id))
    : FIXTURE_IDS;

  mkdirSync(OUT_DIR, { recursive: true });
  const openai = new OpenAI();
  let calls = 0;

  for (const id of ids) {
    const fixture = FIXTURES[id];
    const lines = [
      ...fixture.transcript.flatMap((entry) =>
        entry.kind === "elf" ? [{ who: entry.elf, text: entry.text }] : [],
      ),
      { who: "santa" as const, text: fixture.verdict.reason },
    ];
    for (const line of lines) {
      const text = capForSpeech(cleanForSpeech(line.text));
      if (!text) continue;
      const key = replayKey(line.who, text);
      const file = path.join(OUT_DIR, `${key}.mp3`);
      if (existsSync(file)) continue;
      const { voice, instructions } = VOICE_STYLES[line.who];
      const speech = await openai.audio.speech.create({
        model: SPEECH_MODEL,
        voice,
        instructions,
        input: text,
        response_format: "mp3",
      });
      writeFileSync(file, Buffer.from(await speech.arrayBuffer()));
      calls++;
      console.log(`${id}: wrote ${key}.mp3`);
    }
  }

  const keys = readdirSync(OUT_DIR)
    .filter((name) => name.endsWith(".mp3"))
    .map((name) => name.replace(/\.mp3$/, ""))
    .sort();
  writeFileSync(path.join(OUT_DIR, "manifest.json"), JSON.stringify(keys));
  console.log(`done: ${calls} API calls, ${keys.length} files`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "failed");
  process.exit(1);
});
