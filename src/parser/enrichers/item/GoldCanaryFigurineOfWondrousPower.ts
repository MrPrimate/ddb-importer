import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature } from "./_ItemActivities";

/**
 * Gold Canary Figurine of Wondrous Power (Fizban's Treasury of Dragons): thrown within 60 feet it
 * becomes a giant canary mount for up to 8 hours (once per dawn, the item's use) or, while you are
 * missing half or more of your hit points, an adult gold dragon for up to 1 hour (once a year, its
 * own use, restored by hand). Both obey you; neither is summoned (the giant canary is no SRD
 * creature, and the summon table has no Adult Gold Dragon entry: loop-back list).
 */
export default class GoldCanaryFigurineOfWondrousPower extends DDBEnricherData {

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
        duration: { value: "8", units: "hour", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Gold Dragon Form", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "action",
        activationValue: 1,
        activationCondition: "While you are missing half or more of your hit points: an adult gold dragon (no legendary or lair actions) that obeys you; once a year, restore the use by hand",
        noConsumeTargets: false,
        addActivityConsume: true,
        targetType: "space",
        data: {
          uses: { spent: 0, max: "1", recovery: [] },
          range: { value: "60", units: "ft", special: "", override: true },
          duration: { value: "1", units: "hour", special: "", override: true },
        },
      }),
      itemFeature("Revert", {
        activationType: "action",
        condition: "Speak the command word while touching the creature: it becomes a figurine again",
      }),
    ];
  }

}
