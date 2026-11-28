/**
 * SpellListFactory.addSpellsByDefinitionId tops up an existing spell list from DDB spell
 * definition ids (the Mystic Arcanum choice options). These pin the id to uuid resolution and the
 * source book each spell is filed under; the journal writes themselves need a live compendium.
 */
// the lib barrel first: entering through SpellListFactory walks lib -> muncher -> DDBSpellListFactory
// while SpellListFactory is still mid-evaluation, and the subclass extends undefined
import { CompendiumHelper } from "../../../src/lib/_module";
import SpellListFactory from "../../../src/parser/spells/SpellListFactory";

const SPELL_INDEX = [
  { uuid: "Compendium.world.ddb-spells.Item.circle", flags: { ddbimporter: { definitionId: 101 } } },
  { uuid: "Compendium.world.ddb-spells.Item.eyebite", flags: { ddbimporter: { definitionId: 102 } } },
  { uuid: "Compendium.world.ddb-spells.Item.homebrew", flags: { ddbimporter: { definitionId: 103 } } },
];

function makeFactory({ useBasicRules = false } = {}) {
  vi.spyOn(CompendiumHelper, "getCompendiumType").mockImplementation(((type: string) => {
    return type === "spells" ? { index: SPELL_INDEX } : { index: [] };
  }) as any);
  (globalThis as any).game.settings.get = (_module: string, key: string) => (key === "use-basic-rules" ? useBasicRules : false);

  const factory = new SpellListFactory({ type: "class" });
  const built: { acronym: string; uuids: string[] }[] = [];
  factory.init = vi.fn(async () => undefined);
  factory.buildSpellList = vi.fn(async (source: ISpellListSource, name: string) => {
    built.push({ acronym: source.acronym, uuids: [...factory.uuidsBySourceAndSpellListName[source.acronym][name]] });
  });
  factory.registerSpellLists = vi.fn(async () => undefined);
  return { factory, built };
}

describe("SpellListFactory.addSpellsByDefinitionId", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("files each resolved spell under its source book", async () => {
    const { factory, built } = makeFactory();
    const phb2024 = factory.sources?.find((s) => s.id === 145);
    const resolvedIds = await factory.addSpellsByDefinitionId("Warlock", [
      { id: 101, sourceId: 145 },
      { id: 102, sourceId: 145 },
    ]);
    expect(resolvedIds).toEqual([101, 102]);
    expect(built).toEqual([{
      acronym: phb2024?.acronym,
      uuids: ["Compendium.world.ddb-spells.Item.circle", "Compendium.world.ddb-spells.Item.eyebite"],
    }]);
    expect(factory.registerSpellLists).toHaveBeenCalledTimes(1);
  });

  it("moves Basic Rules spells to the Player's Handbook when Basic Rules journals are off", async () => {
    const { factory, built } = makeFactory();
    const phb2014 = factory.sources?.find((s) => s.id === 2);
    await factory.addSpellsByDefinitionId("Warlock", [{ id: 101, sourceId: 1 }]);
    expect(built.map((b) => b.acronym)).toEqual([phb2014?.acronym]);
  });

  it("falls back to the Homebrew journal for an unknown or missing source", async () => {
    const { factory, built } = makeFactory();
    await factory.addSpellsByDefinitionId("Warlock", [{ id: 103, sourceId: null }, { id: 101, sourceId: 87654321 }]);
    expect(built).toEqual([{
      acronym: "Homebrew",
      uuids: ["Compendium.world.ddb-spells.Item.homebrew", "Compendium.world.ddb-spells.Item.circle"],
    }]);
  });

  it("writes and registers nothing when no definition id is in the compendium", async () => {
    const { factory } = makeFactory();
    const resolvedIds = await factory.addSpellsByDefinitionId("Warlock", [{ id: 999, sourceId: 145 }]);
    expect(resolvedIds).toEqual([]);
    expect(factory.buildSpellList).not.toHaveBeenCalled();
    expect(factory.registerSpellLists).not.toHaveBeenCalled();
  });

  it("returns only resolved definition IDs from a partially available list", async () => {
    const { factory, built } = makeFactory();
    const resolvedIds = await factory.addSpellsByDefinitionId("Warlock", [
      { id: 999, sourceId: 145 },
      { id: 102, sourceId: 145 },
      { id: 101, sourceId: 145 },
      { id: 102, sourceId: 145 },
    ]);
    expect(resolvedIds).toEqual([102, 101]);
    expect(new Set(built[0].uuids)).toEqual(new Set([
      "Compendium.world.ddb-spells.Item.eyebite", "Compendium.world.ddb-spells.Item.circle",
    ]));
    expect(factory.registerSpellLists).toHaveBeenCalledTimes(1);
  });

  it.each(["available", "sources", "spellCompendium"] as const)("returns no IDs without %s", async (key) => {
    const { factory } = makeFactory();
    if (key === "available") factory.available = false;
    else factory[key] = null;
    expect(await factory.addSpellsByDefinitionId("Warlock", [{ id: 101, sourceId: 145 }])).toEqual([]);
    expect(factory.buildSpellList).not.toHaveBeenCalled();
    expect(factory.registerSpellLists).not.toHaveBeenCalled();
  });

  it.each(["buildSpellList", "registerSpellLists"] as const)("does not report success when %s rejects", async (method) => {
    const { factory } = makeFactory();
    vi.mocked(factory[method]).mockRejectedValueOnce(new Error("List unavailable"));
    await expect(factory.addSpellsByDefinitionId("Warlock", [{ id: 101, sourceId: 145 }]))
      .rejects.toThrow("List unavailable");
    expect(await factory.addSpellsByDefinitionId("Warlock", [{ id: 101, sourceId: 145 }])).toEqual([101]);
  });
});

describe("SpellListFactory.generateSpellUuidsForSourceAndSpellList", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const spell = (id: string, name: string, is2024: boolean) => ({
    uuid: `Compendium.world.ddb-spells.Item.${id}`, name,
    flags: { ddbimporter: { originalName: name, is2014: !is2024, is2024 } },
  });

  it("matches a book's short name to DDB's possessive spell name for the same ruleset", async () => {
    const { factory } = makeFactory();
    (factory as any).spellCompendium = { index: [
      spell("laughter2014", "Hideous Laughter", false),
      spell("laughter2024", "Tasha's Hideous Laughter", true),
      spell("bond2024", "Rary’s Telepathic Bond", true),
      spell("hangover", "Hangover", true),
      spell("charm2024", "Charm Person", true),
      spell("charmPrefixed", "Someone's Charm Person", true),
    ] };
    factory.uuidsBySourceAndSpellListName.VSSPP ??= {};
    await factory.generateSpellUuidsForSourceAndSpellList("VSSPP", "Oath of Revelry",
      ["Charm Person", "Hideous Laughter", "Hangover", "Telepathic Bond", "Not A Spell"], ["is2024"]);
    // an exact name wins over a possessive one; a 2014-only exact name is not taken for 2024
    expect(factory.uuidsBySourceAndSpellListName.VSSPP["Oath of Revelry"].map((u: string) => u.split(".").pop()))
      .toEqual(["charm2024", "laughter2024", "hangover", "bond2024"]);
  });

  it("drops a table's qualifier and resolves a book tag to DDB's reprint of that book", async () => {
    const { factory } = makeFactory();
    (factory as any).spellCompendium = { index: [
      spell("glyph", "Glyph of Warding", true),
      spell("animals", "Conjure Animals", true),
      spell("absorb", "Absorb Elements", true),
      spell("absorbFoE", "Absorb Elements (Frontiers of Eberron)", true),
      spell("earthbind", "Earthbind", true),
    ] };
    factory.uuidsBySourceAndSpellListName.TEST ??= {};
    await factory.generateSpellUuidsForSourceAndSpellList("TEST", "Qualified",
      ["Glyph of Warding (Thunder)", "Conjure Animals (bats, rats, or wolves only)", "Absorb Elements FoE", "Earthbind FoE"], ["is2024"]);
    // a tag with no matching reprint falls back to the bare name
    expect(factory.uuidsBySourceAndSpellListName.TEST.Qualified.map((u: string) => u.split(".").pop()))
      .toEqual(["glyph", "animals", "absorbFoE", "earthbind"]);
  });

  it("maps a 2014 name to its 2024 spell and links a spell with only a 2014 printing", async () => {
    const { factory } = makeFactory();
    (factory as any).spellCompendium = { index: [
      spell("hand2014", "Arcane Hand", false),
      spell("hand2024", "Bigby's Hand", true),
      spell("spirit2014", "Healing Spirit", false),
    ] };
    factory.uuidsBySourceAndSpellListName.TEST ??= {};
    await factory.generateSpellUuidsForSourceAndSpellList("TEST", "Fallbacks",
      ["Arcane Hand", "Healing Spirit", "Not A Spell"], ["is2024"]);
    expect(factory.uuidsBySourceAndSpellListName.TEST.Fallbacks.map((u: string) => u.split(".").pop()))
      .toEqual(["hand2024", "spirit2014"]);
  });
});

/** A pack index stand-in: Foundry's Collection is a Map with an array-style find. */
class TestIndex extends Map<string, any> {
  find(fn: (entry: any) => boolean) {
    return [...this.values()].find(fn);
  }
}

describe("SpellListFactory._getSpellListJournal", () => {
  const source: ISpellListSource = { id: 1, acronym: "PHB", label: "Player's Handbook" };

  it("reuses the journal under its fixed id when the index lost its flags", async () => {
    const { factory } = makeFactory();
    const id = factory._spellListJournalId(source);
    const journal = { _id: id, name: source.label };
    // indexed by a narrower getIndex call: no flags.ddbimporter to match on
    const index = new TestIndex([[id, { _id: id, name: source.label }]]);
    factory.journalCompendium = { index, getDocument: vi.fn(async () => journal) } as any;
    const create = vi.spyOn(factory, "_createSpellListJournal").mockResolvedValue(undefined);

    expect(await factory._getSpellListJournal(source)).toBe(journal);
    expect(create).not.toHaveBeenCalled();
  });

  it("creates the journal when neither the flags nor the fixed id match", async () => {
    const { factory } = makeFactory();
    factory.journalCompendium = { index: new TestIndex(), getDocument: vi.fn() } as any;
    const created = { _id: "created", name: source.label };
    const create = vi.spyOn(factory, "_createSpellListJournal").mockResolvedValue(created as any);

    expect(await factory._getSpellListJournal(source)).toBe(created);
    expect(create).toHaveBeenCalledWith(source);
  });
});
