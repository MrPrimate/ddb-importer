import { itemFeature } from "./_ItemActivities";
import CrookedMoonPotion from "./_CrookedMoonPotion";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Jinxed Rum (The Crooked Moon Part One): for an hour each D20 Test rolls a d4 (a d6 with
 * Heightened Potency): 2 or more adds the number, a 1 rolls an extra d20 and keeps the lowest. The
 * die is a roll of its own to make with each test.
 */
export default class JinxedRum extends CrookedMoonPotion {

  get drinkDuration(): { value: string; units: TDurationUnit } {
    return { value: "1", units: "hour" };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const condition = "While the rum lasts, when you make a D20 Test: on a 2 or higher add the number to the roll; on a 1 roll an extra d20 and use the lowest roll";
    return [
      itemFeature("Strange Luck", { condition, roll: activityRoll({ formula: "1d4", name: "Strange Luck" }) }),
      itemFeature("Strange Luck (Heightened Potency)", { condition, roll: activityRoll({ formula: "1d6", name: "Strange Luck" }) }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Jinxed Rum",
        activityMatch: "Drink",
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "When you make a D20 Test, roll 1d4 (1d6 with Heightened Potency). On a 2 or higher, add the number to the roll. On a 1, roll an extra d20 and use the lowest roll.",
        },
      },
    ];
  }

}
