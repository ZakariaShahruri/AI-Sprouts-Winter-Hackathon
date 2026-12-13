import { describe, expect, it } from "vitest";

import {
  CHEERS,
  DEBATE,
  ELVES,
  GIFTS,
  RECIPIENT,
  VERDICT,
  elfById,
  elfTurnNumber,
} from "./mock-content";

describe("direction mock content", () => {
  it("has a four-line gift tag poem", () => {
    expect(VERDICT.tagPoem).toHaveLength(4);
  });

  it("gives every elf a ruling and a cheer count", () => {
    for (const elf of ELVES) {
      expect(VERDICT.rulings[elf.id].length).toBeGreaterThan(0);
      expect(CHEERS[elf.id]).toBeGreaterThanOrEqual(0);
    }
  });

  it("has four elf turns and one heckle, each turn short", () => {
    const elfTurns = DEBATE.filter((turn) => turn.kind === "elf");
    expect(elfTurns).toHaveLength(4);
    expect(DEBATE.filter((turn) => turn.kind === "heckle")).toHaveLength(1);
    for (const turn of elfTurns) {
      expect(turn.text.split(/\s+/).length).toBeLessThanOrEqual(60);
    }
  });

  it("picks one of the gifts", () => {
    expect(GIFTS.map((gift) => gift.name)).toContain(VERDICT.pick);
    expect(RECIPIENT.budget).toBeGreaterThan(0);
  });

  it("looks up elves by id and rejects unknown ids", () => {
    expect(elfById("jinx").name).toBe("Jinx");
    expect(() => elfById("santa" as never)).toThrow(/Unknown elf/);
  });

  it("numbers elf turns, skipping heckles", () => {
    expect(elfTurnNumber(0)).toBe(1);
    expect(elfTurnNumber(2)).toBe(3);
    expect(elfTurnNumber(4)).toBe(4);
  });
});
