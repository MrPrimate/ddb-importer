import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The shard possesses a Medium or smaller object within 30 feet. A creature wearing or carrying that
 * object can be granted an extra 1d8 Force damage on each of its attacks that hit and resistance to
 * Psychic damage. The possession is a utility on the object; the extra damage is not the shard's own
 * roll but part of the benefits, an effect applied to the bearer from a creature-targeted activity.
 */
export default class InhabitObject extends _MonsterFeatureSupport {

  get bearerDice(): string | null {
    return this.text.match(/\battacks deals an extra (\d+d\d+) force damage on a hit\b/i)?.[1] ?? null;
  }

  override get type(): IDDBActivityType {
    return _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    const range = this.text.match(/\bobject it can see within (\d+) feet\b/i)?.[1];
    return {
      removeDamageParts: true,
      targetType: "object",
      targetCount: "1",
      noTemplate: true,
      ...(range ? { rangeValue: Number(range), rangeType: "ft", overrideRange: true } : {}),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.bearerDice) return [];
    const bearer = this.extra("Bearer's Benefits", "ddbShardBearer01", "utility", {
      activationOverride: specialActivation(
        "While the shard inhabits an object, for the creature wearing or carrying it",
      ),
    });
    // The benefits effect links to this activity, so it keeps effects.
    return [{ ...bearer, overrides: { ...bearer.overrides, noeffect: false } }];
  }

  override get effects(): IDDBEffectHint[] {
    const dice = this.bearerDice;
    if (!dice) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Inhabited Object: Bearer's Benefits",
        activityMatch: "Bearer's Benefits",
        options: {
          description: `Granted by the shard to the creature wearing or carrying the object it inhabits: each attack deals an extra ${dice} Force damage on a hit, and resistance to Psychic damage.`,
        },
        changes: [
          ...(["mwak", "rwak", "msak", "rsak"] as const).map((type) => C.unsignedAddChange(`${dice}[force]`, 20, `system.rolls.damage.${type}.bonus`)),
          C.damageResistanceChange("psychic"),
        ],
      },
    ];
  }

}
