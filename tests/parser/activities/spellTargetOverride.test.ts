// The feature factory initializes the real activity/enricher dependency chain first.
import "../../../src/parser/features/CharacterFeatureFactory";
import DDBSpellActivity from "../../../src/parser/activities/DDBSpellActivity";
import DDBSpellEnricher from "../../../src/parser/enrichers/DDBSpellEnricher";
import { targetPatch } from "../../../src/parser/enrichers/data/ActivityShapes";
import type DDBSpell from "../../../src/parser/spells/DDBSpell";
import { installActivityConfigStubs } from "../../_fixtures/ddb/stubs";

beforeAll(() => {
  installActivityConfigStubs();
});

/** Synthetic area spell: a 20 ft sphere over any number of creatures. */
async function areaSpell() {
  const name = "Test Cloud";
  const definition = { name, level: 3, description: "", modifiers: [], range: { rangeValue: 60 } };
  const parent = {
    name,
    originalName: name,
    is2014: false,
    ddbDefinition: definition,
    spellData: { definition },
    data: {
      name,
      type: "spell",
      effects: [],
      flags: {},
      system: {
        description: { value: "" },
        target: {
          template: { type: "sphere", size: "20", units: "ft", count: "", contiguous: false },
          affects: { type: "creature", count: "", choice: false, special: "" },
        },
        activities: {},
      },
    },
  } as unknown as DDBSpell;
  const enricher = new DDBSpellEnricher({ activityGenerator: DDBSpellActivity });
  parent.enricher = enricher;
  await enricher.load({ ddbParser: parent, is2014: false });
  return parent;
}

/**
 * A spell activity's `build.targetOverride` replaces the spell's whole target: a block without a
 * template is a follow-up (an Ongoing Save, a ray's save, a self teleport, Scatter's five creatures)
 * that targets what its `affects` names and must not ask for the spell's area again. Copying the spell's missing sections in would give 77 such
 * activities in the spell corpus the cast's template.
 */
describe("spell activity targetOverride", () => {
  it("keeps the spell's template off a block that names only affects", async () => {
    const parent = await areaSpell();
    const ongoing = new DDBSpellActivity({ type: "save", name: "Ongoing Save", ddbParent: parent });
    ongoing.build({
      generateSave: true,
      generateTarget: true,
      targetOverride: targetPatch({ type: "creature", count: "1" }),
    });
    expect(ongoing.data.target).toEqual({ affects: { type: "creature", count: "1" }, override: true });
  });
});
