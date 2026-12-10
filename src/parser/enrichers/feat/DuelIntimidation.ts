import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Northlands Holmganga Master, the "Duel Intimidation" DDB action: a Bonus Action Charisma
 * (Intimidation) check against your holmganga opponent, judged by the GM. On a success you have
 * Advantage on your next attack against it and it has Disadvantage on its next attack against you.
 */
export default class DuelIntimidation extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "bonus",
      activationCondition: "Against your holmganga opponent",
      targetType: "creature",
      data: {
        roll: activityRoll({ formula: "1d20 + @skills.itm.total", name: "Intimidation check" }),
      },
    };
  }

}
