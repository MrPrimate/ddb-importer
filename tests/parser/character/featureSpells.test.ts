// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompendiumHelper, DDBItemImporter } from "../../../src/lib/_module";
import DDBItem from "../../../src/parser/item/DDBItem";
import CharacterSpellFactory from "../../../src/parser/spells/CharacterSpellFactory";
import DDBCharacter from "../../../src/parser/DDBCharacter";
import GenericSpellFactory from "../../../src/parser/spells/GenericSpellFactory";
import { describeKeptFeatureSpells, ensureFeatureSpellsInCompendium, findMissingFeatureSpells } from "../../../src/parser/character/featureSpells";
import DDBEnricherFactoryMixin from "../../../src/parser/enrichers/mixins/DDBEnricherFactoryMixin";
import * as ItemEnrichers from "../../../src/parser/enrichers/item/_module";
import * as SpellEnrichers from "../../../src/parser/enrichers/spell/_module";
import * as TraitEnrichers from "../../../src/parser/enrichers/trait/_module";
import * as ClassEnrichers from "../../../src/parser/enrichers/class/_module";
import { makeDdbCharacterData } from "../../_fixtures/ddb/factories";

// Features that cast a spell through a cast activity link the spells compendium's copy, and the
// spell parse drops DDB's copy. A character import munches the missing ones before the features
// are parsed, and keeps DDB's copy of any spell whose cast still found none.

function spell(id: number, name: string, componentId: number, extra: Record<string, any> = {}) {
  return {
    id: id * 10,
    componentId,
    usesSpellSlot: false,
    limitedUse: null,
    definition: { id, name, level: 1, sources: [] },
    ...extra,
  };
}

function classFeature(id: number, name: string) {
  return { definition: { id, name, classId: 1, componentId: id } };
}

const ddb = makeDdbCharacterData({
  character: {
    classes: [{
      level: 20,
      definition: { id: 1, name: "Warlord" },
      classFeatures: [
        classFeature(500, "Nature's Gift"),
        classFeature(501, "Armor of Shadows"),
        classFeature(502, "Leadership Dice"),
      ],
    }],
    feats: [{ definition: { id: 700, name: "Spellfire Spark" }, componentId: 0 }],
    spells: {
      class: [
        // FEATURE_LEVELED_SPELLS_IGNORE: the slot-less leveled spell is cast, the cantrip stays
        spell(1001, "Snare", 500),
        spell(1001, "Snare", 500),
        spell(1002, "Druidcraft", 500, { definition: { id: 1002, name: "Druidcraft", level: 0, sources: [] } }),
        // IGNORE_SPELLS_GRANTED_BY_CLASS_FEATURES drops it whatever its slot use
        spell(1003, "Mage Armor", 501, { usesSpellSlot: true }),
        // not a casting feature
        spell(1004, "Bless", 502),
        // a feature the character does not have
        spell(1005, "Fog Cloud", 999),
      ],
      feat: [spell(1006, "Sacred Flame", 700, { definition: { id: 1006, name: "Sacred Flame", level: 0, sources: [] } })],
      race: [],
      item: [],
    },
  },
}) as unknown as IDDBData;

describe("CharacterSpellFactory.featureCastSpellEntries", () => {
  it("lists the spells the spell parse drops for a casting feature, once per definition", () => {
    const found = CharacterSpellFactory.featureCastSpellEntries(ddb);
    expect(found.map(({ entry, featureName }) => [entry.definition.name, featureName])).toEqual([
      ["Snare", "Nature's Gift"],
      ["Mage Armor", "Armor of Shadows"],
      ["Sacred Flame", "Spellfire Spark"],
    ]);
  });
});

describe("CharacterSpellFactory#keepFeatureCastSpell", () => {
  const factoryFor = (ensure = true) => {
    const ddbCharacter = new DDBCharacter({ ensureFeatureSpellsInCompendium: ensure });
    return { factory: { ddbCharacter }, ddbCharacter };
  };
  const keep = (factory: any, entry: any, featureName = "Nature's Gift") =>
    CharacterSpellFactory.prototype.keepFeatureCastSpell.call(factory, entry, featureName);

  it("keeps and records DDB's copy when a cast of the spell found no compendium spell", () => {
    const { factory, ddbCharacter } = factoryFor();
    // a cast that only linked the other ruleset's printing records nothing
    ddbCharacter.recordFeatureCastFailure("Snare (1 Leadership Die)");
    expect(keep(factory, spell(1001, "Snare", 500))).toBe(true);
    expect(ddbCharacter.keptFeatureCastSpells.map(({ entry, featureName }) => [entry.definition.name, featureName]))
      .toEqual([["Snare", "Nature's Gift"]]);
  });

  it("drops it when no cast of it failed", () => {
    const { factory, ddbCharacter } = factoryFor();
    expect(keep(factory, spell(1004, "Bless", 502))).toBe(false);
    expect(ddbCharacter.keptFeatureCastSpells).toEqual([]);
  });

  it("drops it as before outside a character import", () => {
    const { factory, ddbCharacter } = factoryFor(false);
    ddbCharacter.recordFeatureCastFailure("Snare");
    expect(keep(factory, spell(1001, "Snare", 500))).toBe(false);
  });

  it("matches a cast name without its restriction suffix, possessive owner or curly apostrophes", () => {
    expect(DDBCharacter.featureCastKey("Tasha’s Hideous Laughter (1st level)")).toBe("hideous laughter");
    expect(DDBCharacter.featureCastKey("Hideous Laughter")).toBe("hideous laughter");
  });
});

describe("DDBEnricherFactoryMixin#_addCompendiumSpellToCastActivity", () => {
  afterEach(() => vi.restoreAllMocks());

  const cast = async (found: any[]) => {
    vi.spyOn(DDBEnricherFactoryMixin, "getCompendiumSpellUuidsFromNames").mockResolvedValue(found);
    const ddbCharacter = new DDBCharacter({ ensureFeatureSpellsInCompendium: true });
    const activity: any = {};
    await DDBEnricherFactoryMixin.prototype._addCompendiumSpellToCastActivity.call(
      { ddbParser: { ddbCharacter } } as any, "Moonbeam", activity,
    );
    return { ddbCharacter, activity };
  };

  it("records a cast that found no spell", async () => {
    const { ddbCharacter, activity } = await cast([]);
    expect(activity.spell?.uuid).toBeUndefined();
    expect(ddbCharacter.featureCastFailed("Moonbeam")).toBe(true);
  });

  it("records nothing for a linked cast", async () => {
    const { ddbCharacter, activity } = await cast([{ uuid: "Compendium.world.spells.Item.moonbeam" }]);
    expect(activity.spell.uuid).toBe("Compendium.world.spells.Item.moonbeam");
    expect(ddbCharacter.featureCastFailed("Moonbeam")).toBe(false);
  });

  it("tolerates a stand-in character that does not track casts", async () => {
    vi.spyOn(DDBEnricherFactoryMixin, "getCompendiumSpellUuidsFromNames").mockResolvedValue([]);
    await expect(DDBEnricherFactoryMixin.prototype._addCompendiumSpellToCastActivity.call(
      { ddbParser: { ddbCharacter: {} } } as any, "Moonbeam", {} as any,
    )).resolves.toBeDefined();
  });
});

describe("describeKeptFeatureSpells", () => {
  it("names the spells, their features, and says the copies skip the feature's costs", () => {
    const text = describeKeptFeatureSpells([{ entry: spell(1001, "Snare", 500) as any, featureName: "Nature's Gift" }]);
    expect(text).toContain("Snare (Nature's Gift)");
    expect(text).toContain("do not spend the feature's own costs");
  });
});

describe("findMissingFeatureSpells", () => {
  it("matches the compendium by DDB definition id", () => {
    const spells = CharacterSpellFactory.featureCastSpellEntries(ddb);
    const missing = findMissingFeatureSpells(spells, { index: [{ flags: { ddbimporter: { definitionId: 1003 } } }] });
    expect(missing.map(({ entry }) => entry.definition.id)).toEqual([1001, 1006]);
  });
});

describe("ensureFeatureSpellsInCompendium", () => {
  const originalIsGM = (globalThis as any).game.user?.isGM;

  beforeEach(() => {
    vi.spyOn(DDBItem, "prepareSpellCompendiumIndex").mockResolvedValue(undefined as any);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    (globalThis as any).game.user.isGM = originalIsGM;
  });

  it("munches nothing when the compendium holds every spell", async () => {
    (globalThis as any).game.user.isGM = true;
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue({
      index: [1001, 1003, 1006].map((definitionId) => ({ flags: { ddbimporter: { definitionId } } })),
    } as any);
    const getSpells = vi.spyOn(GenericSpellFactory, "getSpells");
    await ensureFeatureSpellsInCompendium(ddb);
    expect(getSpells).not.toHaveBeenCalled();
  });

  it("leaves the compendium alone for a player", async () => {
    (globalThis as any).game.user.isGM = false;
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue({ index: [] } as any);
    const getSpells = vi.spyOn(GenericSpellFactory, "getSpells");
    await ensureFeatureSpellsInCompendium(ddb);
    expect(getSpells).not.toHaveBeenCalled();
  });

  it("munches generic copies of the missing spells and keeps the import going when that fails", async () => {
    (globalThis as any).game.user.isGM = true;
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue({
      index: [{ flags: { ddbimporter: { definitionId: 1003 } } }],
    } as any);
    const getSpells = vi.spyOn(GenericSpellFactory, "getSpells").mockRejectedValue(new Error("no write access"));
    await expect(ensureFeatureSpellsInCompendium(ddb)).resolves.toBeUndefined();
    // no feature limited use or slot-less casting reaches the compendium
    expect(getSpells.mock.calls[0][0].map((entry: any) => [entry.definition.id, entry.usesSpellSlot, entry.limitedUse]))
      .toEqual([[1001, true, null], [1006, true, null]]);
  });
});

describe("DDBItemImporter allowDeleteAll", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    foundry.utils.setProperty(CONFIG, "DDBI.DEV.deleteAllBeforeUpdate", false);
  });

  it("keeps the DEV delete-all option from emptying the pack on an add-only write", () => {
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue({ configure: () => undefined, metadata: { id: "world.spells" } } as any);
    foundry.utils.setProperty(CONFIG, "DDBI.DEV.deleteAllBeforeUpdate", true);
    expect(new DDBItemImporter("spells", [], { allowDeleteAll: false }).deleteAllBeforeUpdate).toBe(false);
    expect(new DDBItemImporter("spells", []).deleteAllBeforeUpdate).toBe(true);
  });

  it("carries the add-only write through buildHandler", async () => {
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue({ configure: () => undefined, metadata: { id: "world.items" } } as any);
    for (const method of ["init", "iconAdditions", "updateCompendium", "buildIndex"] as const) {
      vi.spyOn(DDBItemImporter.prototype, method).mockResolvedValue(undefined as any);
    }
    foundry.utils.setProperty(CONFIG, "DDBI.DEV.deleteAllBeforeUpdate", true);
    expect((await DDBItemImporter.buildHandler("items", [], false, { allowDeleteAll: false })).deleteAllBeforeUpdate).toBe(false);
    expect((await DDBItemImporter.buildHandler("items", [], false, {})).deleteAllBeforeUpdate).toBe(true);
  });

  it("keeps every enricher that writes its own compendium documents add-only", () => {
    for (const options of [
      ItemEnrichers.EvolvedItem.handlerOptions,
      ItemEnrichers.LifeSteal.handlerOptions,
      SpellEnrichers.ShadowBlade.handlerOptions,
      TraitEnrichers.Hexblood.EerieToken.handlerOptions,
      ClassEnrichers.Artificer.ExperimentalElixir.featureHandlerOptions,
    ]) {
      expect(options.allowDeleteAll).toBe(false);
    }
  });
});
