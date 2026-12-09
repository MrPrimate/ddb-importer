// @vitest-environment jsdom
// the factory loads the companion module graph in an order the type file alone does not
import "../../../src/parser/companions/DDBCompanionFactory";
import DDBCompanionMixin from "../../../src/parser/companions/DDBCompanionMixin";
import { getGuardianOfFaith } from "../../../src/parser/companions/types/GuardianOfFaith";
import { getConjureVermin } from "../../../src/parser/companions/types/ConjureVermin";
import { getPhantomSteed } from "../../../src/parser/companions/types/PhantomSteed";
import { getCreepingTouch } from "../../../src/parser/companions/types/SRDCreatures";
import DDBMonsterFactory from "../../../src/parser/DDBMonsterFactory";

// A summon's version rises to "2" once its stub gets enriched art, so a world copy stored at "1"
// is rebuilt. The flag lands on the stub addEnrichedImageData returns, never on the spell.
describe("companion summon version from enriched images", () => {
  let enrich = false;

  beforeEach(() => {
    // the summon actor stub's token disposition
    vi.stubGlobal("CONST", { ...CONST, TOKEN_DISPOSITIONS: { SECRET: -2 } });
    vi.spyOn(DDBCompanionMixin.prototype, "getFeature").mockResolvedValue([]);
    vi.spyOn(DDBCompanionMixin, "addEnrichedImageData").mockImplementation(async (stub) => {
      if (enrich) foundry.utils.setProperty(stub, "flags.monsterMunch.enrichedImages", true);
      return stub;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const input = (name: string) => ({
    ddbParser: { is2014: false },
    document: { name, flags: {} },
    raw: "<p>Any enemy that moves to a space within 10 feet of the guardian makes a saving throw.</p>",
    text: "",
  }) as unknown as ICompanionData;

  it.each([true, false])("Guardian of Faith (enriched: %s)", async (enriched) => {
    enrich = enriched;
    const data = input("Guardian of Faith");
    const result = await getGuardianOfFaith(data);
    expect(result.GuardianOfFaith2024.version).toBe(enriched ? "2" : "1");
    expect(foundry.utils.getProperty(data.document, "flags.monsterMunch.enrichedImages")).toBeUndefined();
  });

  // the parsed DDB stat blocks these two start from: the 2024 Riding Horse and Spider
  const parsed = (actor: Record<string, unknown>) => {
    vi.spyOn(DDBMonsterFactory.prototype, "fetchDDBMonsterSourceData").mockResolvedValue(undefined as never);
    vi.spyOn(DDBMonsterFactory.prototype, "parse").mockResolvedValue({ actors: [actor] } as never);
  };

  it.each([true, false])("Phantom Steed (enriched: %s)", async (enriched) => {
    enrich = enriched;
    parsed({ name: "Riding Horse", flags: {}, system: { source: { rules: "2024" }, attributes: {} } });
    const result = await getPhantomSteed(input("Phantom Steed"));
    expect(result.PhantomSteed2024.version).toBe(enriched ? "2" : "1");
  });

  it.each([true, false])("Creeping Touch (enriched: %s)", async (enriched) => {
    enrich = enriched;
    parsed({ name: "Spider", flags: { ddbimporter: { id: 4775844 } }, system: { source: { rules: "2024" } } });
    const result = await getCreepingTouch(input("Creeping Touch"));
    expect(result.CreepingHand2024.version).toBe(enriched ? "2" : "1");
  });

  it.each([true, false])("Conjure Vermin (enriched: %s)", async (enriched) => {
    enrich = enriched;
    const result = await getConjureVermin(input("Conjure Vermin"));
    expect(result.ConjureVermin.version).toBe(enriched ? "2" : "1");
  });
});
