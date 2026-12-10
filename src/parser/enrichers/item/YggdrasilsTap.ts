import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Yggdrasil's Tap (The Pugilist Class): DDB's +1. On a hit you can roll and spend a Hit Point Die: the
 * target takes extra piercing damage equal to the roll and you regain as many Hit Points. Tap spends
 * the smallest or the largest die (one activity each, as Reaper's Reward) and deals the spent die's
 * roll (`@consumed.hd`); the heal takes that roll as its situational bonus.
 */
export default class YggdrasilsTap extends DDBEnricherData {

  static tap(size: "smallest" | "largest"): IDDBAdditionalActivity {
    const label = size === "smallest" ? "Smallest" : "Largest";
    const tap = itemProperty(`Tap (${label} Die)`, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      condition: `You hit a creature with the weapon: spend your ${size} Hit Point Die, dealing its roll as extra damage, and enter the roll as the situational bonus of Tap: Regain Hit Points`,
      damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd", types: ["piercing"], scalingMode: "none" })],
      range: { value: null, units: "spec", special: "The creature hit" },
      noeffect: true,
      data: { duration: instantDuration() },
    });
    // the extra damage equals the die's roll, so a critical doesn't double it
    foundry.utils.setProperty(tap, "overrides.data.damage.critical", { allow: false });
    foundry.utils.setProperty(tap, "overrides.noConsumeTargets", false);
    foundry.utils.setProperty(tap, "overrides.additionalConsumptionTargets", [
      { type: "hitDice", target: size, value: "1", scaling: { mode: "", formula: "" } },
    ]);
    return tap;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      YggdrasilsTap.tap("smallest"),
      YggdrasilsTap.tap("largest"),
      itemHeal("Tap: Regain Hit Points", DDBEnricherData.basicDamagePart({ bonus: "0", types: ["healing"] }), {
        condition: "After Tap: enter the Hit Point Die's roll as the situational bonus",
        selfTarget: true,
      }),
    ];
  }

}
