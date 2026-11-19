import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Northlands Greater Blessing of Baldur, the "Divine Resilience" DDB action: finishing a Long Rest,
 * Resistance to one damage type of your choice until the next Long Rest. One effect per damage
 * type, picked from the activity's card.
 */
export default class DivineResilience extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "longRest",
      activationCondition: "Choose a damage type: Resistance to it until your next Long Rest",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return DDBEnricherData.allDamageTypes().map((damageType) => ({
      name: `Divine Resilience: ${utils.capitalize(damageType)} Resistance`,
      activityMatch: "Divine Resilience",
      changes: [DDBEnricherData.ChangeHelper.damageResistanceChange(damageType)],
      options: { durationSeconds: null, expiry: "longRest" },
    }));
  }

}
