import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InterviewPanel } from "@/components/interview/InterviewPanel";

describe("InterviewPanel", () => {
  it("shows a loading line without questions", () => {
    render(<InterviewPanel questions={undefined} onDone={() => {}} />);
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("skips with no answers", () => {
    const onDone = vi.fn();
    render(<InterviewPanel questions={["A?", "B?"]} onDone={onDone} />);
    fireEvent.click(screen.getByRole("button", { name: /skip/i }));
    expect(onDone).toHaveBeenCalledWith([]);
  });

  it("continues with typed answers", () => {
    const onDone = vi.fn();
    render(<InterviewPanel questions={["A?", "B?"]} onDone={onDone} />);
    fireEvent.change(screen.getByLabelText(/A\?/), {
      target: { value: "red" },
    });
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    expect(onDone).toHaveBeenCalledWith([
      { question: "A?", answer: "red" },
      { question: "B?", answer: "" },
    ]);
  });
});
