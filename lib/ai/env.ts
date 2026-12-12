export type AiRole = "ideas" | "elf" | "santa" | "health";

export const DEFAULT_MODEL = "claude-sonnet-5-5";

type Env = Readonly<Record<string, string | undefined>>;

function readVar(env: Env, name: string): string | undefined {
  const value = env[name]?.trim();
  return value ? value : undefined;
}

/** Picks the model for a role. Empty env vars count as unset. */
export function resolveModel(role: AiRole, env: Env = process.env): string {
  const roleOverride =
    role === "elf"
      ? readVar(env, "ELF_MODEL")
      : role === "santa"
        ? readVar(env, "SANTA_MODEL")
        : undefined;

  return roleOverride ?? readVar(env, "ANTHROPIC_MODEL") ?? DEFAULT_MODEL;
}

export function isMockMode(env: Env = process.env): boolean {
  return readVar(env, "AI_MOCK") === "1";
}

export class MockInProductionError extends Error {
  constructor() {
    super("AI_MOCK=1 is not allowed in production");
    this.name = "MockInProductionError";
  }
}

/** Throws when mock mode is switched on in a Vercel production deploy. */
export function assertMockModeAllowed(env: Env = process.env): void {
  if (isMockMode(env) && readVar(env, "VERCEL_ENV") === "production") {
    throw new MockInProductionError();
  }
}
