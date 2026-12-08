// @vitest-environment jsdom
/**
 * DDBItemActivity._generateConsumption: an activity built before its item has a pool spends nothing
 * yet and waits in the item's `_activitiesAwaitingUses` for DDBItem._reconcileDeferredItemConsumption,
 * unless the build states its own targets or adds others.
 */
import DDBItemActivity from "../../../src/parser/activities/DDBItemActivity";

function fakeActivity(max: string | number | null, actionData: Record<string, any> = {}): any {
  return {
    data: { _id: "activityAbc12345" },
    actionData,
    ddbParent: {
      usesOnActivity: false,
      parsingType: "wonderous",
      data: { system: { uses: { max } } },
      _activitiesAwaitingUses: new Set<string>(),
    },
  };
}

const generate = (activity: any, options: Record<string, any> = {}) =>
  DDBItemActivity.prototype._generateConsumption.call(activity, options);

describe("DDBItemActivity._generateConsumption without a pool", () => {
  it("spends the item's pool when it has one", () => {
    const activity = fakeActivity("3");
    generate(activity);
    expect(activity.data.consumption.targets).toEqual([
      { type: "itemUses", target: "", value: 1, scaling: { mode: "", formula: "" } },
    ]);
    expect(activity.ddbParent._activitiesAwaitingUses.size).toBe(0);
  });

  it("waits for a pool when the item has none, a zero max included", () => {
    for (const max of ["", "0", 0, null]) {
      const activity = fakeActivity(max);
      generate(activity);
      expect(activity.data.consumption.targets).toEqual([]);
      expect([...activity.ddbParent._activitiesAwaitingUses]).toEqual(["activityAbc12345"]);
    }
  });

  it("does not wait when the build states its targets or adds others", () => {
    const stated = fakeActivity("");
    generate(stated, { targetOverrides: [] });
    expect(stated.ddbParent._activitiesAwaitingUses.size).toBe(0);

    const added = fakeActivity("");
    const hitDie = { type: "hitDice", target: "smallest", value: "1", scaling: { mode: "", formula: "" } };
    generate(added, { additionalTargets: [hitDie] });
    expect(added.data.consumption.targets).toEqual([hitDie]);
    expect(added.ddbParent._activitiesAwaitingUses.size).toBe(0);
  });
});

describe("DDBItemActivity.hasUsesPool", () => {
  it("counts a max that is not blank or zero", () => {
    expect(DDBItemActivity.hasUsesPool({ system: { uses: { max: "1d4" } } })).toBe(true);
    expect(DDBItemActivity.hasUsesPool({ system: { uses: { max: 2 } } })).toBe(true);
    for (const max of ["", "0", 0, null, undefined]) {
      expect(DDBItemActivity.hasUsesPool({ system: { uses: { max } } })).toBe(false);
    }
    expect(DDBItemActivity.hasUsesPool({ system: {} })).toBe(false);
  });
});
