"use client";

import { useCallback, useRef, useState } from "react";

import {
  InterviewQuestionsSchema,
  withInterview,
  type InterviewAnswer,
} from "@/lib/interview";
import type { Recipient } from "@/lib/schemas";

const TIMEOUT_MS = 12_000;

/**
 * Holly's interview before ideas. `begin` fetches two questions; if that
 * fails or times out, the recipient goes straight to `submit` so the demo
 * flow never blocks.
 */
export function useInterview(submit: (recipient: Recipient) => void) {
  const [pending, setPending] = useState<Recipient | undefined>();
  const [questions, setQuestions] = useState<string[] | undefined>();
  const run = useRef(0);

  const begin = useCallback(
    async (recipient: Recipient) => {
      const id = ++run.current;
      setPending(recipient);
      setQuestions(undefined);
      try {
        const res = await fetch("/api/interview", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ recipient }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        const parsed = InterviewQuestionsSchema.safeParse(await res.json());
        if (run.current !== id) return;
        if (!res.ok || !parsed.success) throw new Error("no questions");
        setQuestions(parsed.data.questions);
      } catch {
        if (run.current !== id) return;
        setPending(undefined);
        submit(recipient);
      }
    },
    [submit],
  );

  const finish = useCallback(
    (answers: InterviewAnswer[]) => {
      if (!pending) return;
      const recipient = pending;
      run.current++;
      setPending(undefined);
      setQuestions(undefined);
      submit(withInterview(recipient, answers));
    },
    [pending, submit],
  );

  return { interviewing: pending !== undefined, questions, begin, finish };
}
