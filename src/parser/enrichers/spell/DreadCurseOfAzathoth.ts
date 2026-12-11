import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * DDB sent the cast with no target. The cursed creature gains a curse point at the end of each of
 * its turns and dies at the third; the points are kept by hand, so the effect is a marker that ends
 * with the spell's concentration.
 */
export default class DreadCurseOfAzathoth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature within range",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dread Curse of Azathoth",
        activityMatch: "Cast",
        options: {
          description: "You gain a curse point at the end of each of your turns. When you gain your third curse point, you die. You lose all curse points when the spell ends.",
        },
      },
    ];
  }

}
