import DDBEnricherData from "../../data/DDBEnricherData";
import { rangedWeaponAttack, targetPatch } from "../../data/ActivityShapes";

/**
 * Web Whip: DDB prints "Ranged Weapon Attack: Attack: +4 to hit", which the parser does not read
 * as an attack, so the hit's damage was a bare damage roll. It is the +4 ranged weapon attack it
 * describes; the pull toward the skinweaver is by hand.
 */
export default class WebWhip extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        attack: rangedWeaponAttack({ bonus: "4", flat: true }),
        target: targetPatch({ type: "creatureOrObject", count: "1" }),
      },
    };
  }

}
