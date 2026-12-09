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

describe("SpellListFactory._getJournalSpellListPage", () => {
  const source: ISpellListSource = { id: 145, acronym: "PHB 2024", label: "Player's Handbook" };

  /** A journal stand-in whose embedded page writes land in its pages collection. */
  function makeJournal(pages: any[] = []) {
    const collection = new TestIndex(pages.map((p) => [p._id, p]));
    return {
      pages: collection,
      createEmbeddedDocuments: vi.fn(async (_type: string, data: any[]) => {
        for (const d of data) collection.set(d._id, { ...d, type: "spells" });
      }),
      updateEmbeddedDocuments: vi.fn(async (_type: string, updates: any[]) => {
        for (const u of updates) foundry.utils.mergeObject(collection.get(u._id), u);
      }),
    };
  }
  const page = (_id: string, identifier: string, type = "subclass") =>
    ({ _id, name: "Circle of the Moon Spell List", type: "spells", system: { type, identifier } });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names a class list by the class", async () => {
    const { factory } = makeFactory();
    const journal = makeJournal();
    const created = await factory._getJournalSpellListPage(journal as any, "Druid", source);
    expect(created?.system.identifier).toBe("druid");
  });

  it("names a subclass list by the identifier it is given", async () => {
    const { factory } = makeFactory();
    factory.type = "subclass";
    const journal = makeJournal();
    const created = await factory._getJournalSpellListPage(journal as any, "Circle of the Moon", source, { identifier: "circle-moon" });
    expect(created?.system).toMatchObject({ type: "subclass", identifier: "circle-moon" });
  });

  it("gives an earlier page for the subclass the new identifier instead of adding another", async () => {
    const { factory } = makeFactory();
    factory.type = "subclass";
    const journal = makeJournal([page("old", "moon")]);
    const found = await factory._getJournalSpellListPage(journal as any, "Circle of the Moon", source,
      { identifier: "circle-moon", earlierIdentifiers: ["circle-moon", "moon"] });
    expect(found?._id).toBe("old");
    expect(found?.system.identifier).toBe("circle-moon");
    expect(journal.createEmbeddedDocuments).not.toHaveBeenCalled();
  });

  it("leaves the other ruleset's page alone even when it is named an earlier identifier", async () => {
    const { factory } = makeFactory();
    factory.type = "subclass";
    // the 2014 Trickster's page; the 2024 list's feature-name form is also `trickster`
    const journal = makeJournal([page("legacy", "trickster")]);
    const created = await factory._getJournalSpellListPage(journal as any, "Trickster", source,
      { identifier: "trickster-patron", earlierIdentifiers: ["trickster-patron", "trickster"], otherIdentifiers: ["trickster"] });
    expect(created?._id).not.toBe("legacy");
    expect(created?.system.identifier).toBe("trickster-patron");
    expect(journal.pages.get("legacy").system.identifier).toBe("trickster");
  });

  it("leaves another kind of list with an earlier identifier alone", async () => {
    const { factory } = makeFactory();
    factory.type = "subclass";
    const journal = makeJournal([page("classList", "moon", "class")]);
    const created = await factory._getJournalSpellListPage(journal as any, "Circle of the Moon", source,
      { identifier: "circle-moon", earlierIdentifiers: ["moon"] });
    expect(created?._id).not.toBe("classList");
    expect(journal.pages.get("classList").system.identifier).toBe("moon");
  });

  it("does not add a subclass's spells to a class list of the same identifier", async () => {
    const { factory } = makeFactory();
    factory.type = "subclass";
    const journal = makeJournal([page("classList", "druid", "class")]);
    const created = await factory._getJournalSpellListPage(journal as any, "Druid", source, { identifier: "druid" });
    expect(created?._id).not.toBe("classList");
    expect(created?.system).toMatchObject({ type: "subclass", identifier: "druid" });
  });

  it("finds a free page id when the name's and the identifier's are both taken", async () => {
    const { factory } = makeFactory();
    factory.type = "subclass";
    const journal = makeJournal();
    // the identifier stub is truncated, so these two share one
    for (const identifier of ["first-patron", "dragon-ascendant-patron", "dragon-ascetic-patron"]) {
      await factory._getJournalSpellListPage(journal as any, "Expanded Spell List", source, { identifier });
    }
    expect([...journal.pages.values()].map((p) => p.system.identifier))
      .toEqual(["first-patron", "dragon-ascendant-patron", "dragon-ascetic-patron"]);
  });

  it("gives a second subclass whose feature shares a list name a page of its own", async () => {
    const { factory } = makeFactory();
    factory.type = "subclass";
    const journal = makeJournal();
    const first = await factory._getJournalSpellListPage(journal as any, "Expanded Spell List", source, { identifier: "first-patron" });
    const second = await factory._getJournalSpellListPage(journal as any, "Expanded Spell List", source, { identifier: "second-patron" });
    expect(second?._id).not.toBe(first?._id);
    expect([first?.system.identifier, second?.system.identifier]).toEqual(["first-patron", "second-patron"]);
  });
});
