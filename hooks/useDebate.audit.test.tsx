import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createFixtureSource } from "@/lib/data-source/fixture";
import { copy } from "@/lib/copy";
import { getPreset } from "@/lib/presets";

import { useWorkshop } from "./useWorkshop";

const walt = getPreset("walt").recipient;

describe("budget audit in the debate", () => {
  it("has Santa interrupt exactly once when a champion costs 90% of the budget", async () => {
    const { result } = renderHook(() =>
      useWorkshop(createFixtureSource({ chunkSize: 200 })),
    );
    act(() => result.current.submit(walt));
    await waitFor(() => expect(result.current.phase).toBe("ideas-ready"));
    act(() => result.current.startDebate());
    await waitFor(() => expect(result.current.phase).toBe("verdict"), {
      timeout: 8000,
    });

    const santa = result.current.debateStageProps.transcript.filter(
      (entry) => entry.kind === "santa",
    );
    expect(santa).toHaveLength(1);
    expect(copy.court.auditLines).toContain(santa[0]!.text);
  });
});
