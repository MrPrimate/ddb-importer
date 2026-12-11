import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Up to twelve creatures who finish the hour-long feast gain, for 24 hours, +10 feet of speed and
 * +2 to Dexterity saving throws. The exhaustion level removed and the one use of Ember Belly are in
 * the description.
 */
export default class TamhGonsFieryFestivalFeast extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Feast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "12",
          choice: true,
          special: "Up to twelve creatures who partake of the meal",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fiery Festival Feast",
        options: {
          durationSeconds: 86400,
          description: "Blessed by Tamh Gon for 24 hours: reduce your exhaustion level by one (once, by hand), your speed increases by 10 feet, you have a +2 bonus to Dexterity saving throws, and you can use the effect of the Ember Belly spell once.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("10"),
          DDBEnricherData.ChangeHelper.signedAddChange("2", 20, "system.abilities.dex.bonuses.save"),
        ],
      },
    ];
  }

}
