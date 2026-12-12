import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { actionActivation, activityConsumption, itemUsesTarget, rangePatch } from "../../data/ActivityShapes";

/**
 * The Champion either heals or harms the creature it touches, on the same use. The parser's save
 * is the harm; the heal is a separate activity spending the same use. An unwilling creature's save
 * against the heal is left in the description.
 */
export default class TouchOfLifeAndDeath extends _MonsterFeatureSupport {

  get healFormula(): string | null {
    return (/\brestoring \d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) hit points\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    return this.healFormula ? { name: "Harm" } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const formula = this.healFormula;
    if (!formula) return [];
    const heal = this.extra("Heal", "ddbTouchLifeHeal", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      generateHealing: true,
      healingPart: this.damage(formula, "healing"),
      // either choice spends the touch's use
      generateConsumption: true,
      consumptionOverride: activityConsumption({ targets: [itemUsesTarget()], spellSlot: false }),
      activationOverride: actionActivation(),
      rangeOverride: rangePatch({ units: "ft", value: "5" }),
    });
    // `extra` clears consumption targets, which the heal keeps
    return [{ ...heal, overrides: { noeffect: true } }];
  }

}
