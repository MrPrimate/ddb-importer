import DDBEncounter from "../../../src/parser/encounters/DDBEncounter";
import CompendiumHelper from "../../../src/lib/CompendiumHelper";

function makeEncounterData(overrides: Partial<IDDBEncounterData> = {}): IDDBEncounterData {
  return {
    id: "enc-1",
    name: "Goblin Ambush",
    inProgress: true,
    turnNum: 2,
    roundNum: 1,
    difficulty: 2,
    description: "<p>Four goblins wait in the brush.</p>",
    rewards: "200 XP",
    flavorText: "Arrows fly from the trees.",
    campaign: { id: 100, name: "Phandelver" },
    monsters: [
      { id: 16907, quantity: 3, name: "Goblin" },
      { id: 99999, quantity: 1, name: "Missing Boss" },
    ],
    players: [
      { id: 5001, name: "Aragorn", hidden: false },
      { id: 5002, name: "Legolas", hidden: false },
      { id: 5003, name: "Secret DMPC", hidden: true },
    ],
    ...overrides,
  } as unknown as IDDBEncounterData;
}

describe("DDBEncounter", () => {
  const originalActors = (game as any).actors;

  afterEach(() => {
    (game as any).actors = originalActors;
    vi.restoreAllMocks();
  });

  it("throws when constructed without ddbEncounterData", () => {
    expect(() => new DDBEncounter()).toThrow("DDBEncounter requires ddbEncounterData");
  });

  it("matches compendium monsters and world characters (including string vs number ids), excludes hidden players, and reports missing entries", async () => {
    const mockPack = {
      getIndex: vi.fn().mockResolvedValue([]),
      index: [
        { _id: "mon-goblin-id", name: "Goblin", flags: { ddbimporter: { id: "16907" } } },
      ],
    };
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue(mockPack as any);

    const worldActors = [
      { id: "actor-aragorn", name: "Aragorn", flags: { ddbimporter: { dndbeyond: { characterId: "5001" } } } },
    ];
    (game as any).actors = worldActors;

    const encounter = new DDBEncounter({ ddbEncounterData: makeEncounterData() });
    const parsed = await encounter.parseEncounter();

    expect(mockPack.getIndex).toHaveBeenCalledWith({ fields: ["name", "flags.ddbimporter.id"] });
    expect(parsed.difficulty).toEqual({ id: 2, name: "Medium", color: "brown" });
    expect(parsed.goodMonsterIds).toEqual([{ ddbId: 16907, name: "Goblin", id: "mon-goblin-id", quantity: 3 }]);
    expect(parsed.missingMonsterIds).toEqual([{ ddbId: 99999, quantity: 1 }]);
    expect(parsed.missingMonsters).toBe(true);

    expect(parsed.goodCharacterData).toEqual([{ id: "actor-aragorn", name: "Aragorn", ddbId: 5001 }]);
    // Secret DMPC is hidden and must not appear in missingCharacterData
    expect(parsed.missingCharacterData).toEqual([{ ddbId: 5002, name: "Legolas" }]);
    expect(parsed.missingCharacters).toBe(true);
  });

  it("returns empty data safely when the monster compendium is missing", async () => {
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue(undefined as any);

    const encounter = new DDBEncounter({ ddbEncounterData: makeEncounterData() });
    const parsed = await encounter.parseEncounter();

    expect(parsed).toEqual({});
  });

  it("reports no missing participants when all resolve and maps null difficulty to No challenge", async () => {
    const mockPack = {
      getIndex: vi.fn().mockResolvedValue([]),
      index: [
        { _id: "mon-goblin-id", name: "Goblin", flags: { ddbimporter: { id: 16907 } } },
      ],
    };
    vi.spyOn(CompendiumHelper, "getCompendiumType").mockReturnValue(mockPack as any);
    (game as any).actors = [
      { id: "actor-aragorn", name: "Aragorn", flags: { ddbimporter: { dndbeyond: { characterId: 5001 } } } },
    ];

    const encounter = new DDBEncounter({
      ddbEncounterData: makeEncounterData({
        difficulty: null,
        monsters: [{ id: 16907, quantity: 2 } as any],
        players: [{ id: 5001, name: "Aragorn", hidden: false } as any],
      }),
    });
    const parsed = await encounter.parseEncounter();

    expect(parsed.difficulty).toEqual({ id: null, name: "No challenge", color: "grey" });
    expect(parsed.missingMonsters).toBe(false);
    expect(parsed.missingCharacters).toBe(false);
  });
});
