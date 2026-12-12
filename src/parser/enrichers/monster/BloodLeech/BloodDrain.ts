import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityRoll } from "../../data/ActivityShapes";

/**
 * The leech's bonus action drains the creature it is attached to. Hit point loss is not damage, so
 * it is a plain roll the GM subtracts from the creature's hit points, past temporary hit points and
 * resistance.
 */
export default class BloodDrain extends _MonsterFeatureSupport {
  get loss(): string | null {
    const match = this.text.match(/the attached creature loses (\d+)(?:\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\))? hit points/i);
    return match ? match[2] ?? match[1] : null;
  }

  override get type(): IDDBActivityType | null {
    return this.loss ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    const loss = this.loss;
    if (!loss) return null;
    return {
      targetType: "creature",
      activationCondition: "Only while attached to a creature. Subtract the roll from its current hit points (not temporary hit points; resistance does not apply).",
      data: {
        roll: activityRoll({ formula: loss, name: "Hit Point Loss" }),
      },
    };
  }
}
