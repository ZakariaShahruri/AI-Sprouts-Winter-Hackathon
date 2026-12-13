import { describe, expect, it } from "vitest";
import { missingCheers, recordedCheers } from "./useReplayGallery";
import { initialWorkshopState } from "@/lib/workshop-machine";
import { FIXTURES } from "@/lib/fixtures/registry";

describe("replay gallery", () => {
  it("tops each elf up to the recorded count", () => {
    expect(
      missingCheers(
        { bolt: 1, holly: 2, jinx: 0 },
        { bolt: 3, holly: 0, jinx: 0 },
      ),
    ).toEqual(["holly", "holly"]);
  });

  it("reads the recorded cheers for the recipient", () => {
    const walt = FIXTURES.walt;
    expect(walt).toBeDefined();
    const state = { ...initialWorkshopState, recipient: walt!.recipient };
    expect(recordedCheers(state)).toEqual({ bolt: 1, holly: 3, jinx: 5 });
  });

  it("has nothing to read without a recipient", () => {
    expect(recordedCheers(initialWorkshopState)).toBeUndefined();
  });
});
