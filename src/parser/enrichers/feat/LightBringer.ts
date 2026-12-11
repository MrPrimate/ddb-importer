import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Astarion's Book of Hungers Light Bringer. Sun's Healing is DDB's action, routed here by name: a
 * Bonus Action heal spending a Hit Point Die (the largest) and healing the roll. It has its own
 * once per Short or Long Rest use; the feat's Long Rest use is Solar Luminance's. Light is DDB's
 * spell grant. Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class LightBringer extends Generic {

  static SUNS_HEALING = "Sun's Healing";

  get isSunsHealing(): boolean {
    return this.name === LightBringer.SUNS_HEALING;
  }

  override get type(): IDDBActivityType | null {
    return this.isSunsHealing ? DDBEnricherData.ACTIVITY_TYPES.HEAL : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isSunsHealing) return null;
    return {
      name: LightBringer.SUNS_HEALING,
      activationType: "bonus",
      activationCondition: "While within sunlight",
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd", types: ["healing"] }),
        uses: limitedUses({ max: "1", period: "sr" }),
        consumption: {
          spellSlot: false,
          scaling: { allowed: false, max: "" },
          targets: [
            { type: "activityUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
            { type: "hitDice", target: "largest", value: "1", scaling: { mode: "", formula: "" } },
          ],
        } as I5eActivityConsumption,
      },
    };
  }

}
