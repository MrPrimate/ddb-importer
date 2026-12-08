// @vitest-environment jsdom
/**
 * An item's own save deals half damage on a success only when its text says so: dnd5e reads a blank
 * outcome as half, so DDBItem sets the primary save's `damage.onSave` from the text ("succeed or take"
 * is none), and the Potion of Poison's enricher makes its damage full, as its save only decides a
 * condition. Where half wording follows another of the item's saves, the outcome stays blank. Built on
 * real DDB payloads from the private audit fixture submodule (tests/audit/fixtures/items). Skips when
 * the submodule is not populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const POTION_OF_POISON = "112130694:9228937";
const POTION_OF_POISON_2014 = "112130694:4712";
const BEAD_OF_FORCE = "112130694:9180132";
const DUST_OF_DRYNESS = "112130694:9228523";
const GUNPOWDER_KEG = "2103445194:198";
const SKYLIT_GREAVES = "112130694:9445503";
const WANTED = [POTION_OF_POISON, POTION_OF_POISON_2014, BEAD_OF_FORCE, DUST_OF_DRYNESS, GUNPOWDER_KEG, SKYLIT_GREAVES];

describe.skipIf(!itemFixturesPresent())("an item's own save outcome", () => {
  let built = new Map<string, any>();

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
    built = await importFixtureItems([...findItemDefinitions(WANTED).values()], true);
  }, 120_000);

  const outcomes = (key: string): string[] => {
    const doc = built.get(key);
    expect(doc, key).toBeDefined();
    return Object.values(doc.system.activities)
      .filter((activity: any) => activity.type === "save")
      .map((activity: any) => activity.damage?.onSave ?? "");
  };

  it("deals nothing on a success when the text has no half", () => {
    expect(outcomes(BEAD_OF_FORCE)).toEqual(["none"]);
  });

  it("deals the Potion of Poison's damage either way, and only the drink's", () => {
    expect(outcomes(POTION_OF_POISON)).toEqual(["full"]);
    expect(outcomes(POTION_OF_POISON_2014)).toEqual(["full"]);
    // the 2014 potion's later tick each turn is not the save's damage
    const save: any = Object.values(built.get(POTION_OF_POISON_2014).system.activities).find((activity: any) => activity.type === "save");
    expect(save.damage.parts.map((part: any) => `${part.number}d${part.denomination}`)).toEqual(["3d6"]);
    // which the enricher rolls as its own damage, for the 2014 potion only
    const turnDamage = (key: string) => Object.values(built.get(key).system.activities)
      .filter((activity: any) => activity.type === "damage")
      .map((activity: any) => [activity.name, activity.damage.parts.map((part: any) => `${part.number}d${part.denomination}`)]);
    expect(turnDamage(POTION_OF_POISON_2014)).toEqual([["Poison Each Turn", ["3d6"]]]);
    expect(turnDamage(POTION_OF_POISON)).toEqual([]);
    // the emptied 2014 potion stays for that roll
    const potion = built.get(POTION_OF_POISON_2014);
    expect(potion.system.uses.autoDestroy).toBe(false);
    expect(save.consumption.targets.map((target: any) => [target.type, target.target])).toEqual([["material", potion.system.identifier]]);
  });

  it("halves on a success when the text says so", () => {
    expect(outcomes(DUST_OF_DRYNESS)).toEqual(["half"]);
    // a wording check: DDB gives the keg no damage part
    expect(outcomes(GUNPOWDER_KEG)).toEqual(["half"]);
  });

  it("leaves dnd5e's default when half wording follows another save", () => {
    expect(outcomes(SKYLIT_GREAVES)[0]).toBe("");
  });
});
