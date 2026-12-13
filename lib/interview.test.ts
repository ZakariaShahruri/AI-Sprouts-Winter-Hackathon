import { describe, expect, it } from "vitest";

import {
  InterviewQuestionsSchema,
  appendAnswers,
  buildInterviewPrompt,
  withInterview,
} from "@/lib/interview";
import { NOTES_MAX, type Recipient } from "@/lib/schemas";

const recipient: Recipient = {
  name: "Walt",
  ageGroup: "senior",
  interests: ["birds"],
  budget: 40,
  notes: "Loves mornings.",
};

describe("interview", () => {
  it("appends answered questions to the notes", () => {
    const notes = appendAnswers("Loves mornings.", [
      { question: "Favourite bird?", answer: "Robin" },
      { question: "Garden?", answer: "" },
    ]);
    expect(notes).toBe("Loves mornings. Favourite bird? Robin");
  });

  it("leaves notes alone when nothing was answered", () => {
    expect(appendAnswers("Hi", [{ question: "Q?", answer: " " }])).toBe("Hi");
    expect(appendAnswers(undefined, [])).toBeUndefined();
  });

  it("never exceeds the notes limit", () => {
    const long = "x".repeat(NOTES_MAX - 5);
    const notes = appendAnswers(long, [
      { question: "Question here?", answer: "y".repeat(80) },
    ]);
    expect(notes!.length).toBeLessThanOrEqual(NOTES_MAX);
  });

  it("withInterview returns a recipient with merged notes", () => {
    const out = withInterview(recipient, [{ question: "Q?", answer: "A" }]);
    expect(out.notes).toBe("Loves mornings. Q? A");
    expect(withInterview(recipient, [])).toBe(recipient);
  });

  it("requires exactly two questions", () => {
    expect(
      InterviewQuestionsSchema.safeParse({ questions: ["a?b"] }).success,
    ).toBe(false);
    expect(
      InterviewQuestionsSchema.safeParse({ questions: ["One?", "Two?"] })
        .success,
    ).toBe(true);
  });

  it("builds a prompt with the recipient details", () => {
    const prompt = buildInterviewPrompt({ recipient });
    expect(prompt.messages[0]?.content).toContain("Walt");
    expect(prompt.system).toContain("Holly");
  });
});
