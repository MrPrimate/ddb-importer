import { utils } from "../../../lib/_module";
import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A hit makes the target vulnerable to one chosen damage type until the spell ends: one effect per
 * type on the attack, applied from the card (they end with the concentration). Immunity to the type
 * becoming resistance, and resistance being lost, are in the description. midi applies every
 * linked effect unless asked to choose, so the attack sets `chooseEffects`.
 */
export default class DivineArrow extends DDBEnricherData {

  static TYPES = ["acid", "cold", "fire", "lightning", "necrotic", "radiant", "thunder"];

  override get activity(): IDDBActivityData {
    return {
      data: {
        midiProperties: { chooseEffects: true },
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return DivineArrow.TYPES.map((type) => ({
      name: `Divine Arrow: Vulnerable to ${utils.capitalize(type)}`,
      options: {
        description: `You are vulnerable to ${type} damage. If you are immune to it, you instead have resistance; if you resist it, you lose that resistance.`,
      },
      changes: [
        DDBEnricherData.ChangeHelper.damageVulnerabilityChange(type),
      ],
    }));
  }

}
