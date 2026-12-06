import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Oozemat Coat (Heliana's Guide to Monster Hunting: Part 1): after each long rest while attuned,
 * Resistance to acid, fire, lightning or poison until the next: four disabled transfer effects, the
 * chosen one enabled by hand. Halving the damage of a failed Harvesting check is described. DDB's
 * description-only utility stands.
 */
export default class OozematCoat extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return ["acid", "fire", "lightning", "poison"].map((type) => ({
      name: `Adaptive Resistance: ${utils.capitalize(type)}`,
      options: {
        transfer: true,
        disabled: true,
        durationSeconds: null,
        expiry: null,
        description: `Resistance to ${type} damage until you finish your next long rest. Choose one damage type after each long rest and enable only its effect. You also take half the damage from failing a Harvesting check.`,
      },
      changes: [DDBEnricherData.ChangeHelper.damageResistanceChange(type)],
    }));
  }

}
