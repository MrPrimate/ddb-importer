import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "71 (11d12) damage of a type of the aspect's choosing: acid, cold, fire, lightning, or poison":
 * the parser reads no type from that wording, so the breath's damage is given the listed types to
 * pick from when it is rolled.
 */
export default class ChromaticFlames extends _MonsterFeatureSupport {

  get choice(): { number: number; denomination: number; types: string[] } | null {
    const match = this.text.match(/\((\d+)d(\d+)\) damage of a type of [^:]+:\s*([^.]+)\./i);
    if (!match) return null;
    const types = DDBEnricherData.allDamageTypes().filter((type) => new RegExp(`\\b${type}\\b`, "i").test(match[3]));
    return types.length ? { number: Number(match[1]), denomination: Number(match[2]), types } : null;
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
