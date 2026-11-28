/**
 * Metamagic Adept's picks arrive as DDB feat actions ("Metamagic - Careful Spell" in 2014,
 * "Metamagic: Careful Spell" in 2024) and are built as their own documents, which must resolve to
 * the same enrichers as the Sorcerer's picks.
 */
import * as FeatEnrichers from "../../../src/parser/enrichers/feat/_module";
import DDBFeatEnricher from "../../../src/parser/enrichers/DDBFeatEnricher";
import { makeEnricherData } from "../../_fixtures/ddb/factories";

function resolve(name: string): string | null {
  const enricher = new DDBFeatEnricher({ activityGenerator: null as any }) as any;
  enricher.name = name;
  enricher.is2014 = true;
  enricher.isCustomAction = false;
  enricher.ddbParser = { ddbDefinition: { isHomebrew: false } };
  enricher._getNameHint();
  return enricher._loadEnricherData()?.constructor?.name ?? null;
}

describe("feat-granted metamagic picks", () => {
  it.each([
    ["Metamagic - Careful Spell", "MetamagicGeneric"],
    ["Metamagic - Quickened Spell", "MetamagicGeneric"],
    ["Metamagic - Twinned Spell", "MetamagicTwinnedSpell"],
    ["Metamagic: Careful Spell", "MetamagicGeneric"],
    ["Metamagic Adept", "MetamagicAdept"],
  ])("%s -> %s", (name, expected) => {
    expect(resolve(name)).toBe(expected);
  });

  it("builds only the sorcery point pool from Metamagic Adept's own actions", () => {
    const adept = makeEnricherData(FeatEnrichers.MetamagicAdept, { ddbParser: { isMuncher: true } });
    expect(adept.useDefaultAdditionalActivities).toBe(true);
    expect(adept.builtFeaturesFromActionFilters).toEqual(["Sorcery Points (Metamagic Adept)"]);
  });
});
