// @vitest-environment jsdom
// the factory loads the companion module graph in an order the type file alone does not
import "../../../src/parser/companions/DDBCompanionFactory";
import { clockworkForceAction } from "../../../src/parser/companions/types/ConjureConstructs";

// invented wording in the shape of a conjured spirit's effect paragraph
const SAVE_EFFECT = "<p><strong>Gear Blast.</strong> The target makes a Strength saving throw, taking 2d8 Thunder damage on a failed save or half as much damage on a successful one.";

describe("Conjure Constructs effect wording", () => {
  it("rewrites a spell-style save into stat block save wording the monster parser builds a save from", () => {
    expect(clockworkForceAction(SAVE_EFFECT)).toBe(
      "<p><em><strong>Gear Blast.</strong></em> Strength Saving Throw: DC equals your spell save DC, one creature or object within 5 feet. Failure: 9 (2d8) Thunder damage. Success: Half damage.</p>",
    );
  });

  it("leaves an effect with no save or no damage as printed", () => {
    const ward = "<p><strong>Cog Shield.</strong> The target gains Temporary Hit Points equal to 1d4 plus your spellcasting ability modifier.";
    expect(clockworkForceAction(ward)).toBe(`${ward}</p>`);
  });
});
