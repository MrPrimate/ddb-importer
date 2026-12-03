// @vitest-environment jsdom

import DDBMuncher from "../../src/apps/DDBMuncher";
import DDBMuleHandler from "../../src/muncher/DDBMuleHandler";
import MuncherSettings from "../../src/lib/MuncherSettings";
import DDBSources from "../../src/lib/DDBSources";
import PatreonHelper from "../../src/lib/PatreonHelper";
import { resetMockSettings, setMockSettings } from "../_setup/foundryMocks";

/**
 * The 2024 class munch list also offers the 2014 classes DDB has no 2024 version of, marked
 * "(2014)", and fetches their subclasses as 2014 ones.
 */

function klass(id: number, name: string, sourceId: number): IDDBMuleClassDefinition {
  return {
    id,
    name,
    isHomebrew: false,
    sources: [{ sourceId, pageNumber: null, sourceType: 1 }],
  } as unknown as IDDBMuleClassDefinition;
}

const classes = [
  klass(1, "Fighter", 2),
  klass(2, "Fighter", 145),
  klass(3, "Blood Hunter", 13),
  // a 2014-only class from a book that is not chosen
  klass(4, "Gunslinger", 99),
];

describe("2014-only classes in the class munch list", () => {
  let subclassRulesVersions: Record<number, string | undefined>;

  beforeEach(() => {
    resetMockSettings();
    setMockSettings({
      "munching-policy-character-species": [], "munching-policy-character-classes": [3],
      "munching-policy-character-subclasses": {}, "munching-policy-character-class-rules-version": "2024",
      "munching-policy-character-dont-grab-existing": false, "munching-policy-character-fetch-homebrew": false,
      "munching-policy-character-only-homebrew": false, "munching-policy-character-url": "",
    });
    vi.spyOn(PatreonHelper, "getPatreonTier").mockReturnValue("GOD" as ReturnType<typeof PatreonHelper.getPatreonTier>);
    vi.spyOn(PatreonHelper, "calculateAccessMatrix").mockReturnValue({ experimentalMid: true } as ReturnType<typeof PatreonHelper.calculateAccessMatrix>);
    vi.spyOn(DDBSources, "getChosenSourceIdSet").mockReturnValue(new Set([2, 13, 145]));
    vi.spyOn(DDBSources, "is2014Source").mockImplementation((s) => s.sourceId !== 145);
    vi.spyOn(DDBMuleHandler, "getList").mockImplementation(async (type) => (type === "class" ? classes : []) as any);
    vi.spyOn(DDBMuleHandler, "getMuleCampaignId").mockResolvedValue(null);
    subclassRulesVersions = {};
    vi.spyOn(DDBMuleHandler, "getSubclassesCached").mockImplementation(async ({ classId, rulesVersion }) => {
      subclassRulesVersions[Number(classId)] = rulesVersion;
      return [];
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    resetMockSettings();
  });

  it("offers the Blood Hunter, marked (2014), in the 2024 list, but not the 2014 Fighter", async () => {
    const context = await MuncherSettings.getCharacterMuncherSettings();
    expect(context.selectedClasses.map((c) => c.id).sort()).toEqual([2, 3]);
    expect(context.selectedClasses.find((c) => c.id === 3)?.label).toMatch(/^Blood Hunter \(2014\) \(/);
    expect(context.selectedClasses.find((c) => c.id === 2)?.label).not.toContain("(2014)");
    expect(context.subclassSelection.map((s) => s.className)).toEqual(["Blood Hunter (2014)"]);
    expect(subclassRulesVersions[3]).toBe("2014");
    expect(context.classMunchEnabled).toBe(true);
  });

  it("lists the 2014 classes unmarked in the 2014 list", async () => {
    setMockSettings({ "munching-policy-character-class-rules-version": "2014" });
    const context = await MuncherSettings.getCharacterMuncherSettings();
    expect(context.selectedClasses.map((c) => c.id).sort()).toEqual([1, 3]);
    expect(context.selectedClasses.find((c) => c.id === 3)?.label).toMatch(/^Blood Hunter \(/);
    expect(context.selectedClasses.find((c) => c.id === 3)?.label).not.toContain("(2014)");
    expect(context.subclassSelection.map((s) => s.className)).toEqual(["Blood Hunter"]);
  });
});

describe("2014-only classes in the class munch", () => {
  let munchedClassIds: (number | null)[];

  function makeMuncher() {
    const app = new DDBMuncher();
    app.characterId = "123";
    vi.spyOn(app, "_disableButtons").mockImplementation(() => undefined);
    vi.spyOn(app, "_enableButtons").mockImplementation(() => undefined);
    vi.spyOn(app, "awaitSettingUpdates").mockResolvedValue();
    vi.spyOn(app, "notifier").mockImplementation(() => undefined);
    vi.spyOn(app, "notifierV2").mockImplementation(() => undefined);
    vi.spyOn(app, "autoRotateMessage").mockImplementation(() => {
      const timer = setTimeout(() => undefined, 0);
      clearTimeout(timer);
      return timer;
    });
    return app;
  }

  beforeEach(() => {
    resetMockSettings();
    setMockSettings({
      // a 2014 Fighter pick saved before a system rules change, next to the Blood Hunter
      "munching-policy-character-classes": [1, 3], "munching-policy-character-subclasses": {},
      "munching-policy-character-class-rules-version": "2024",
      "munching-policy-character-dont-grab-existing": false, "munching-policy-character-fetch-homebrew": false,
      "munching-policy-character-only-homebrew": false, "munching-policy-character-optional-class-features": false,
    });
    vi.spyOn(DDBSources, "getChosenCategoriesAndBooks").mockReturnValue([{ categoryId: 26, sourceIds: [2, 13, 145] }]);
    vi.spyOn(DDBSources, "getChosenSourceIdSet").mockReturnValue(new Set([2, 13, 145]));
    vi.spyOn(DDBSources, "is2014Source").mockImplementation((s) => s.sourceId !== 145);
    vi.spyOn(DDBMuleHandler, "getList").mockImplementation(async (type) => (type === "class" ? classes : []) as any);
    vi.spyOn(DDBMuleHandler, "getMuleCampaignId").mockResolvedValue(null);
    vi.spyOn(DDBMuleHandler, "getSlimCharacters").mockResolvedValue([]);
    vi.spyOn(DDBMuleHandler, "getSubclassesCached").mockImplementation(async ({ classId }) => [
      { id: Number(classId) * 100, name: "Subclass", sources: [{ sourceId: classId === 3 ? 13 : 2, sourceType: 1 }], isHomebrew: false },
    ] as unknown as IDDBMuleSubclassDefinition[]);
    munchedClassIds = [];
    vi.spyOn(DDBMuleHandler.prototype, "process").mockImplementation(async function (this: DDBMuleHandler) {
      munchedClassIds.push(this.classId);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    resetMockSettings();
  });

  it("munches the Blood Hunter but not a saved 2014 Fighter the 2024 picker hides", async () => {
    await DDBMuncher.parseClasses.call(makeMuncher(), null, null);
    expect(munchedClassIds).toEqual([3]);
  });
});
