import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * The living fence's Strength save restrains on a failure, and the damage it names comes later:
 * "While Restrained, a creature takes 7 (2d6) Piercing damage at the start of each of its turns".
 * The parser rolled that damage on the failed save. Here the save carries the Restrained condition
 * and no damage, and the thorns are their own turn-start roll for a restrained creature.
 */
export default class ASucculentDragonsLair extends _MonsterFeatureSupport {

  /** The fence option, from its first sentence to the start-of-turn damage. */
  get fence(): RegExpExecArray | null {
    return (/\bfence\b[\s\S]{0,200}?\bDC (\d+) Strength saving throw\b[\s\S]{0,150}?\bRestrained\b[\s\S]{0,40}?(\d+) \((\d+)d(\d+)\) (\w+) damage at the start of each of its turns/i)
      .exec(this.text);
  }

  override get activity(): IDDBActivityData | null {
    if (!this.fence) return null;
    return { name: "Living Fence", primaryOnly: true, removeDamageParts: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const fence = this.fence;
    if (!fence) return [];
    return [
      this.extra("Fence Thorns", "ddbFenceThorns01", "damage", {
        generateDamage: true,
        damageParts: [_MonsterFeatureSupport.basicDamagePart({
          number: Number(fence[3]), denomination: Number(fence[4]), types: [fence[5].toLowerCase()], scalingMode: "none",
        })],
        activationOverride: activityActivation({
          type: "turnStart",
          condition: "Start of the turn of a creature restrained by the fence.",
        }),
      }),
    ];
  }

  // the line and the tremor are the parser's saves, beside the fence
  override get keepParsedActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.fence) return [];
    return [
      {
        name: "Restrained by the Fence",
        statuses: ["Restrained"],
        activityMatch: "Living Fence",
        options: { transfer: false },
      },
    ];
  }

}
