import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { rangePatch, specialActivation } from "../../data/ActivityShapes";

/**
 * "Instead, she regains 200 hit points. In addition, Arasta's children immediately swarm over her
 * body to protect her, granting her 100 temporary hit points." The parser heals the hit points; the
 * temporary hit points are a second roll on the same use.
 */
export default class ArmorOfSpiders extends _MonsterFeatureSupport {

  get temporary(): string | null {
    return (/\bgranting (?:her|him|it|them) (\d+) temporary hit points\b/i).exec(this.text)?.[1] ?? null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const amount = this.temporary;
    if (!amount) return [];
    return [
      this.extra("Temporary Hit Points", "ddbSpiderArmorTH", "heal", {
        generateHealing: true,
        healingPart: _MonsterFeatureSupport.basicDamagePart({ bonus: amount, types: ["temphp"], scalingMode: "none", scalingNumber: null }),
        targetOverride: _MonsterFeatureSupport.targetWith({ type: "self", count: "1" }),
        rangeOverride: rangePatch({ units: "self" }),
        activationOverride: specialActivation("When the mythic trait regains its hit points."),
      }),
    ];
  }

}
