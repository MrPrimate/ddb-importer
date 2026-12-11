import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "a magical explosion of a particular damage type: cold, fire, lightning, or thunder", then "takes
 * 40 (9d8) damage of the chosen type": the damage is given the listed types to pick from when it is
 * rolled. The creatures the evoker spares are left out of the area by hand.
 */
export default class SculptedExplosion extends _MonsterFeatureSupport {

  get choice(): { number: number; denomination: number; types: string[] } | null {
    const list = this.text.match(/\bof a particular damage type:\s*([^.]+)\./i)?.[1];
    const dice = this.text.match(/\((\d+)d(\d+)\) damage of the chosen type\b/i);
    if (!list || !dice) return null;
    const types = DDBEnricherData.allDamageTypes().filter((type) => new RegExp(`\\b${type}\\b`, "i").test(list));
    return types.length ? { number: Number(dice[1]), denomination: Number(dice[2]), types } : null;
  }

  override get activity(): IDDBActivityData | null {
    const choice = this.choice;
    if (!choice) return null;
    return {
      removeDamageParts: true,
      damageParts: [_MonsterFeatureSupport.basicDamagePart({ ...choice, scalingMode: "none" })],
    };
  }

}
