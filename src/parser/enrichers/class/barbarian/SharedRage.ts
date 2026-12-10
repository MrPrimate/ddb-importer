import DDBEnricherData from "../../data/DDBEnricherData";
import { specialRange } from "../../data/ActivityShapes";

/**
 * Shared Rage (Path of the Primal Spirit). The Resistance is the primal companion's, so this
 * applies it to the companion when the barbarian enters Rage, for as long as a Rage can last.
 */
export default class SharedRage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Shared Rage",
      activationType: "special",
      activationCondition: "When you enter your Rage",
      targetType: "creature",
      targetCount: 1,
      noTemplate: true,
      noConsumeTargets: true,
      data: {
        range: specialRange("Your primal companion"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Shared Rage",
        options: {
          durationSeconds: 600,
          description: "Resistance to Bludgeoning, Piercing and Slashing damage while the barbarian's Rage is active.",
        },
        changes: ["bludgeoning", "piercing", "slashing"]
          .map((type) => DDBEnricherData.ChangeHelper.damageResistanceChange(type)),
      },
    ];
  }

}
