import type {
  ElfTurnRequest,
  IdeasRequest,
  IdeasResponse,
  SantaRequest,
  SantaResponse,
} from "@/lib/schemas";

/**
 * Where a session's data comes from. The live source calls the API; the
 * fixture source replays recorded sessions. The workshop hooks only see this.
 */
export type DataSource = {
  readonly kind: "live" | "fixture";
  getIdeas(request: IdeasRequest, signal?: AbortSignal): Promise<IdeasResponse>;
  /** The raw text of one elf turn, chunk by chunk, trailer included. */
  streamElfTurn(
    request: ElfTurnRequest,
    signal?: AbortSignal,
  ): AsyncIterable<string>;
  getVerdict(
    request: SantaRequest,
    signal?: AbortSignal,
  ): Promise<SantaResponse>;
};

export type DataSourceErrorKind =
  | "http" // the server answered with a bad status
  | "invalid-response" // the body didn't match the schema
  | "network" // the request never got an answer
  | "aborted"; // we cancelled it

export class DataSourceError extends Error {
  readonly kind: DataSourceErrorKind;
  readonly status?: number;

  constructor(
    kind: DataSourceErrorKind,
    message: string,
    options: { status?: number; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "DataSourceError";
    this.kind = kind;
    this.status = options.status;
  }
}

/** Worth an automatic retry: not our bad request, and not a cancel. */
export function isRetryable(error: unknown): boolean {
  if (!(error instanceof DataSourceError)) return true;
  if (error.kind === "aborted") return false;
  if (error.kind === "http" && error.status !== undefined) {
    return error.status >= 500 || error.status === 429;
  }
  return true;
}

export function abortError(): DataSourceError {
  return new DataSourceError("aborted", "The request was cancelled");
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw abortError();
}
