// @vitest-environment jsdom
/**
 * An unattuned item's magic does not work: DDBItemActivity flags the parser's own activities on an
 * item that requires attunement (`visibility.requireMagic`), a weapon's attacks aside, as the enricher
 * factory does for the activities it builds, unless an enricher sets it either way. Built on real DDB
 * payloads from the private audit fixture submodule (tests/audit/fixtures/items). Skips when the
 * submodule is not populated.
 */
import { findItemDefinitions, importFixtureItems, itemFixturesPresent, setupItemFixtureEnvironment } from "./_itemFixtures";

// definition ids are only unique per entity type, so items are picked by DDB's definitionKey
const WAND_OF_PARALYSIS = "112130694:9229190";
const THORN_OF_KREN = "112130694:9625488";
const WAND_OF_ORCUS = "112130694:9229189";
const DOSS_LUTE = "112130694:9228466";
const STAR_OF_IRON = "112130694:8451148";
const MUSCLE_GRAFT = "112130694:10641781";
const WANTED = [WAND_OF_PARALYSIS, THORN_OF_KREN, WAND_OF_ORCUS, DOSS_LUTE, STAR_OF_IRON, MUSCLE_GRAFT];

describe.skipIf(!itemFixturesPresent())("parsed activities on an item that requires attunement", () => {
  let built = new Map<string, any>();
  let restoreToObject = () => undefined as void;

  const importItems = (compendium: boolean) => importFixtureItems([...findItemDefinitions(WANTED).values()], compendium);

  beforeAll(async () => {
    await setupItemFixtureEnvironment();
    // dnd5e's schema fills visibility.requireMagic with false on every new activity, so a gate that
    // only fills an unset value never fires in Foundry; the stub document leaves it out
    const documentClass = (globalThis as any).CONFIG.DND5E.activityTypes.utility.documentClass;
    const toObject = documentClass.prototype.toObject;
    restoreToObject = () => {
      documentClass.prototype.toObject = toObject;
    };
    documentClass.prototype.toObject = function (this: unknown) {
      return { ...toObject.call(this), visibility: { requireMagic: false } };
    };
    built = await importItems(true);
  }, 120_000);

  afterAll(() => restoreToObject());

  const visibility = (doc: any): Record<string, boolean | null> => Object.fromEntries(
    Object.values(doc.system.activities).map((activity: any) => [
      `${activity.name || activity.type}`,
      activity.visibility?.requireMagic ?? null,
    ]),
  );

  it("hides the parsed save of a wand that requires attunement until it is attuned", () => {
    const doc = built.get(WAND_OF_PARALYSIS);
    expect(doc, "Wand of Paralysis fixture").toBeDefined();
    expect(visibility(doc)).toEqual({ save: true });
  });

  it("hides a non-weapon's attack, and leaves the save an enricher marks as usable before attunement", () => {
    const doc = built.get(THORN_OF_KREN);
    expect(doc, "The Thorn of Kren fixture").toBeDefined();
    expect(visibility(doc)).toEqual({ "save": false, "Wis Save": true, "Bite": true });
  });

  it("leaves a weapon's attack and a save made while attuning usable", () => {
    const doc = built.get(WAND_OF_ORCUS);
    expect(doc, "Wand of Orcus fixture").toBeDefined();
    const flags = visibility(doc);
    expect(flags["Save vs Attunement"]).toBe(false);
    expect(Object.entries(flags).filter(([name]) => name !== "Save vs Attunement").map(([, flag]) => flag))
      .toEqual([false]);
  });

  it("flags an effect a weapon's usable attack applies as the item's magic, and no passive effect", () => {
    const doc = built.get(STAR_OF_IRON);
    expect(doc, "Star of Iron fixture").toBeDefined();
    const flagged = (doc.effects ?? []).map((effect: any) => [effect.name, effect.flags?.ddbimporter?.requireMagic ?? null]);
    expect(flagged).toContainEqual(["Star of Iron: Hexed", true]);
    expect((doc.effects ?? []).filter((effect: any) => effect.transfer && effect.flags?.ddbimporter?.requireMagic)).toEqual([]);
  });

  it("leaves the effects of a save made before attunement on its card", () => {
    const doc = built.get(MUSCLE_GRAFT);
    expect(doc, "Muscle Graft fixture").toBeDefined();
    const applied = (doc.effects ?? []).filter((effect: any) => !effect.transfer);
    expect(applied.length).toBeGreaterThan(0);
    expect(applied.filter((effect: any) => effect.flags?.ddbimporter?.requireMagic)).toEqual([]);
  });

  it("leaves the save for a creature playing an instrument unattuned usable", () => {
    const doc = built.get(DOSS_LUTE);
    expect(doc, "Doss Lute fixture").toBeDefined();
    const saves = Object.values(doc.system.activities).filter((activity: any) => activity.type === "save");
    expect(saves.map((activity: any) => activity.visibility?.requireMagic)).toEqual([false]);
  });
});
