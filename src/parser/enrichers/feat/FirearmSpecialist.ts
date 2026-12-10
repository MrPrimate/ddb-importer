import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Critical Role Firearm Specialist: the once per rest reaction rolls a d20 against the firearm's
 * misfire score. Firearm proficiency comes from DDB's modifier; the light firearm bonus action
 * attack is description only.
 */
export default class FirearmSpecialist extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityFirSpfNe0",
      name: "Misfire Reroll",
      activationType: "reaction",
      activationCondition: "You roll a misfire on an attack with a firearm; it does not misfire if the d20 beats its misfire score",
      targetType: "self",
      data: {
        roll: activityRoll({ formula: "1d20", name: "Misfire Reroll" }),
      },
    };
  }

}
