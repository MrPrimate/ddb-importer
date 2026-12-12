import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { limitedUses } from "../../data/ActivityShapes";

/**
 * "Balm of the Summer Court (12d6). ... spend up to 6d6 of their die pool. Roll the spent dice and
 * add them together. The target regains a number of hit points equal to the total ... Amble regains
 * all expended dice when they finish a long rest": the pool is the feature's uses, and the heal
 * spends one die per use, scaling up to the stated limit. The temporary hit point per die is by
 * hand.
 */
export default class BalmOfTheSummerCourt extends _MonsterFeatureSupport {

  get pool(): { size: string; spend: string; die: string } | null {
    const size = (/\((\d+)d(\d+)\)/).exec(`${this.ddbName} ${this.name}`);
    const spend = (/\bspend up to (\d+)d(\d+) of (?:their|its|his|her) die pool\b/i).exec(this.text);
    if (!size || !spend || size[2] !== spend[2]) return null;
    return { size: size[1], spend: spend[1], die: `d${size[2]}` };
  }

  override get type(): IDDBActivityType | null {
    return this.pool ? "heal" : null;
  }

  override get activity(): IDDBActivityData | null {
    const pool = this.pool;
    if (!pool) return null;
    return {
      targetType: "creature",
      targetCount: "1",
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addConsumptionScalingMax: pool.spend,
      data: {
        healing: _MonsterFeatureSupport.basicDamagePart({
          customFormula: `(@scaling)${pool.die}`,
          types: ["healing"],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    const pool = this.pool;
    if (!pool || !(/\bregains all expended dice when (?:they|it|he|she) finish(?:es)? a long rest\b/i).test(this.text)) return null;
    return {
      uses: limitedUses({
        max: pool.size,
        period: "lr",
      }),
    };
  }

}
