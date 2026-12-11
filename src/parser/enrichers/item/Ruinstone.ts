import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Ruinstone, a villain's artifact: once per day, a bonus action undoes one deed (retaking an
 * action, or rerolling a failed saving throw), and the wielder then rolls a d20 for the side
 * effect: on a 5-20 one of their allies disintegrates, on a 1-4 one of the player characters. The
 * parsed utility, with no use, is replaced by one with its own daily use and the roll.
 */
export default class Ruinstone extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Undo a Deed", {
        activationType: "bonus",
        period: "day",
        condition: "Rewind one action you took and take it again, or reroll a failed saving throw",
        roll: activityRoll({ formula: "1d20", name: "Side effect: 1-4 a player character disintegrates, 5-20 one of your allies" }),
      }),
    ];
  }

}
