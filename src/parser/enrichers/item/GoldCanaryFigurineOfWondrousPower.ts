import { itemActivityId, itemFeature } from "./_ItemActivities";
import SRDSummonItem from "./SRDSummonItem";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Gold Canary Figurine of Wondrous Power (Fizban's Treasury of Dragons): thrown within 60 feet it
 * becomes a giant canary mount for up to 8 hours (once per dawn, the item's use) or, while you are
 * missing half or more of your hit points, an adult gold dragon for up to 1 hour (once a year, its
 * own use, restored by hand). Both obey you. The dragon is summoned (the SRD summon table's adult gold
 * dragon); the giant canary is no SRD creature, so its form stays a description utility.
 */
export default class GoldCanaryFigurineOfWondrousPower extends SRDSummonItem {

  /** A re-import keeps the year-long dragon form spent. */
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: ["Gold Dragon Form"] };
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Giant Canary Form",
      activationType: "action",
      activationCondition: "Throw the figurine to a point within 60 feet: a giant canary you can ride, obeying you, until it drops to 0 hit points or you speak the word again",
      targetType: "space",
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "8" }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the table's dragon summon, spending its own yearly use rather than the canary's dawn use
    const dragon = (super.additionalActivities ?? []).map((summon): IDDBAdditionalActivity => ({
      ...summon,
      // the id the activity had before it was the table's summon, so world copies keep it
      init: summon.init ? { ...summon.init, id: itemActivityId(summon.init.name) } : undefined,
      overrides: {
        ...summon.overrides,
        // the table's item-use target is replaced by the activity's own use
        noConsumeTargets: true,
        addActivityConsume: true,
        data: { ...summon.overrides?.data, uses: { spent: 0, max: "1", recovery: [] } },
      },
    }));
    return [
      ...dragon,
      itemFeature("Revert", {
        activationType: "action",
        condition: "Speak the command word while touching the creature: it becomes a figurine again",
      }),
    ];
  }

}
