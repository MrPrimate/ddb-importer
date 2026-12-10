import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Propeller Helm (Waterdeep: Dungeon of the Mad Mage): while worn, an action casts levitate with no
 * components (DDB's item spell or the one read from the description; no stated limit, so at will).
 * Each time the spell ends there is a 50 percent chance the helm becomes nonmagical, a d100 roll.
 */
export default class PropellerHelm extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Magic Loss", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "Each time the levitate spell ends: on 50 or lower the helm becomes nonmagical",
        data: { roll: activityRoll({ formula: "1d100", name: "Magic Loss" }) },
      }),
    ];
  }

}
