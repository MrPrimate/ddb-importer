import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * A failed Dexterity save poisons the target until the end of its next turn. The poison damage
 * starts at 5th level: `@scaling.increase` is the cantrip tier (0 below 5th, then 1, 2 and 3), so
 * the part rolls 0d10, 1d10, 2d10 and 3d10.
 */
export default class Swarm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [
            DDBEnricherData.basicDamagePart({ type: "poison", customFormula: "(@scaling.increase)d10", scalingMode: "none", scalingNumber: null }),
          ],
        }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Swarm: Poisoned",
        statuses: ["Poisoned"],
        options: {
          expiry: "targetEnd",
          description: "Poisoned until the end of your next turn.",
        },
      },
    ];
  }

}
