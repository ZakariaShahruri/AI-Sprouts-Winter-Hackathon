import { z } from "zod";

import { NOTES_MAX, type Recipient } from "@/lib/schemas";

export const QUESTION_MAX = 90;
export const ANSWER_MAX = 80;
export const INTERVIEW_MAX_TOKENS = 600;
export const INTERVIEW_MOCK_KEY = "interview:default";

export const InterviewRequestSchema = z.object({
  recipient: z.object({
    name: z.string().trim().min(1).max(60),
    ageGroup: z.string().max(40),
    interests: z.array(z.string().max(40)).max(10),
    budget: z.number().min(0).max(10000),
    vibe: z.string().max(80).optional(),
    notes: z.string().max(NOTES_MAX).optional(),
  }),
});
export type InterviewRequest = z.infer<typeof InterviewRequestSchema>;

export const InterviewQuestionsSchema = z.object({
  questions: z.array(z.string().trim().min(3).max(QUESTION_MAX)).length(2),
});
export type InterviewQuestions = z.infer<typeof InterviewQuestionsSchema>;

export type InterviewAnswer = { question: string; answer: string };

export function buildInterviewPrompt(request: InterviewRequest): {
  system: string;
  messages: { role: "user"; content: string }[];
} {
  const { recipient } = request;
  const system =
    "You are Holly, a warm, thoughtful North Pole elf. Before the elves hunt " +
    "for gifts you ask exactly two short, friendly, family-friendly " +
    "clarifying questions about the recipient. Each question is one sentence " +
    `under ${QUESTION_MAX} characters, specific to the details given, and ` +
    'never about money. Reply as JSON: {"questions":["...","..."]}.';
  const content = [
    `Name: ${recipient.name}`,
    `Age group: ${recipient.ageGroup}`,
    `Interests: ${recipient.interests.join(", ")}`,
    recipient.vibe ? `Vibe: ${recipient.vibe}` : "",
    recipient.notes ? `Notes: ${recipient.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { system, messages: [{ role: "user", content }] };
}

/** Folds answered questions into the notes, keeping within NOTES_MAX. */
export function appendAnswers(
  notes: string | undefined,
  answers: InterviewAnswer[],
): string | undefined {
  const parts = answers
    .map((a) => ({ question: a.question.trim(), answer: a.answer.trim() }))
    .filter((a) => a.answer.length > 0)
    .map((a) => `${a.question} ${a.answer.slice(0, ANSWER_MAX)}`);
  const base = notes?.trim() ?? "";
  if (parts.length === 0) return base || undefined;
  const room = NOTES_MAX - base.length - 1;
  const extra = parts.join(" ").slice(0, Math.max(0, room));
  const joined = [base, extra].filter(Boolean).join(" ").slice(0, NOTES_MAX);
  return joined || undefined;
}

export function withInterview(
  recipient: Recipient,
  answers: InterviewAnswer[],
): Recipient {
  const notes = appendAnswers(recipient.notes, answers);
  return notes === undefined || notes === recipient.notes
    ? recipient
    : { ...recipient, notes };
}
