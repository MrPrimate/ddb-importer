import DDBMuleHandler from "../../src/muncher/DDBMuleHandler";
import { resetMockSettings, setMockSettings } from "../_setup/foundryMocks";

/**
 * The 2024 class munch also offers the 2014 classes DDB has no 2024 version of (the Blood Hunter),
 * found by name against the 2024 classes.
 */

function klass(id: number, name: string, sourceId: number | null, isHomebrew = false): IDDBMuleClassDefinition {
  return {
    id,
    name,
    isHomebrew,
    sources: sourceId === null ? [] : [{ sourceId, pageNumber: null, sourceType: 1 }],
  } as unknown as IDDBMuleClassDefinition;
}

const classes = [
  klass(1, "Fighter", 2),
  klass(2, "Fighter", 145),
  klass(3, "Blood Hunter", 13),
  klass(4, "Artificer", 67),
  klass(5, "artificer ", 196),
  klass(6, "Warrior", 313),
];

describe("2014 classes without a 2024 version", () => {
  beforeEach(() => {
    resetMockSettings();
    setMockSettings({ "dnd5e.rulesVersion": "modern" });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    resetMockSettings();
  });

  it("returns only the 2014 classes no 2024 class shares a name with", () => {
    expect(DDBMuleHandler.getClassIdsWithout2024Version(classes)).toEqual(new Set([3]));
  });

  it("does not let an unsourced homebrew class stand in for a 2024 version", () => {
    const withHomebrew = [...classes, klass(7, "Blood Hunter", null, true)];
    expect(DDBMuleHandler.getClassIdsWithout2024Version(withHomebrew)).toEqual(new Set([3]));
  });

  it("offers the 2024 classes and the 2014-only ones for a 2024 munch", async () => {
    vi.spyOn(DDBMuleHandler, "getList").mockResolvedValue(classes as any);
    const { isOffered } = await DDBMuleHandler.getOfferedClassFilter("2024");
    expect(classes.filter((c) => isOffered(c)).map((c) => c.id)).toEqual([2, 3, 5, 6]);
    expect(DDBMuleHandler.getList).toHaveBeenCalledWith("class", []);
  });

  it("offers only the 2014 classes for a 2014 munch, without fetching the full list", async () => {
    const getList = vi.spyOn(DDBMuleHandler, "getList").mockResolvedValue(classes as any);
    const { isOffered } = await DDBMuleHandler.getOfferedClassFilter("2014");
    expect(classes.filter((c) => isOffered(c)).map((c) => c.id)).toEqual([1, 3, 4]);
    expect(getList).not.toHaveBeenCalled();
  });
});
