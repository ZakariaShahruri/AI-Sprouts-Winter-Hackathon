"use client";

import { useState } from "react";

import { copy } from "@/lib/copy";
import { ANSWER_MAX, type InterviewAnswer } from "@/lib/interview";

const BUTTON =
  "nameplate cursor-pointer justify-self-start px-6 py-2 hover:bg-brass-bright";
const QUIET_BUTTON =
  "cursor-pointer justify-self-start border border-brass-bright px-6 py-2 text-label text-brass-bright caps hover:bg-surface-bench";

/** Holly's two questions, with Skip and Continue. */
export function InterviewPanel({
  questions,
  onDone,
}: {
  questions: string[] | undefined;
  onDone: (answers: InterviewAnswer[]) => void;
}) {
  const [answers, setAnswers] = useState<string[]>(["", ""]);

  if (!questions) {
    return (
      <p
        role="status"
        className="justify-self-start bg-surface-paper px-6 py-3 font-display text-lede text-ink italic shadow-lamp-sm"
      >
        {copy.interview.loading}
      </p>
    );
  }

  return (
    <form
      data-testid="interview"
      className="grid gap-4 bg-surface-paper p-6 text-body text-ink shadow-lamp"
      onSubmit={(event) => {
        event.preventDefault();
        onDone(
          questions.map((question, i) => ({
            question,
            answer: answers[i] ?? "",
          })),
        );
      }}
    >
      <h2 className="font-display text-title-2">{copy.interview.heading}</h2>
      <p className="text-ink-muted">{copy.interview.intro}</p>
      {questions.map((question, i) => (
        <label key={question} className="grid gap-1">
          <span>{question}</span>
          <input
            type="text"
            maxLength={ANSWER_MAX}
            aria-label={`${copy.interview.answerLabel}: ${question}`}
            className="border border-ink-muted bg-surface-paper px-3 py-2"
            value={answers[i]}
            onChange={(event) =>
              setAnswers((prev) =>
                prev.map((value, j) => (j === i ? event.target.value : value)),
              )
            }
          />
        </label>
      ))}
      <div className="flex flex-wrap gap-4">
        <button type="submit" className={BUTTON}>
          {copy.interview.continue}
        </button>
        <button
          type="button"
          className={QUIET_BUTTON}
          onClick={() => onDone([])}
        >
          {copy.interview.skip}
        </button>
      </div>
    </form>
  );
}
