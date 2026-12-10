import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Collar of the Undead (Grim Hollow Campaign Guide): a Magic action puts the collar on a Humanoid
 * corpse of Large size or smaller that died within the last 10 days, raising it as Undead with 1 Hit
 * Point (by hand). On each of your turns a Bonus Action commands it while it is within 60 feet, and
 * each dawn its Hit Point maximum drops by 1d4 (rolled; a lasting reduction, so not dnd5e's
 * Long Rest maximum damage). DDB's parse read the 60 feet and 10 days as the revival's area and
 * duration.
 */
export default class CollarOfTheUndead extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Raise the Dead",
      activationType: "action",
      activationCondition: "Place the collar around the neck of a Humanoid of Large size or smaller that died within the last 10 days: it returns to life with 1 Hit Point and its creature type becomes Undead",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: specialDuration("Until the collar is removed or the creature is destroyed"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Command the Undead", {
        activationType: "bonus",
        condition: "On each of your turns, command the collared creature while it is within 60 feet of you; without orders it takes the Dodge action and moves only to avoid harm",
        targetCreature: true,
        range: { value: "60", units: "ft" },
      }),
      itemFeature("Soul Slips Away", {
        condition: "Each dawn: the collared creature's Hit Point maximum decreases by the roll; it is destroyed when it reaches 0",
        roll: { formula: "1d4", name: "Hit Point Maximum Lost" },
      }),
    ];
  }

}
