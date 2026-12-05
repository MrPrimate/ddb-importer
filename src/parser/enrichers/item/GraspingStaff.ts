import DDBEnricherData from "../data/DDBEnricherData";
import { chillTouchAttackEffect, itemCantripAttack } from "./_ItemActivities";
import { lastChargeCheck } from "./_LastChargeCheck";

/**
 * Grasping Staff: chill touch costs no charges, or 1 charge to cast at 5th level, with your spell
 * attack bonus. The free cast stays a cast (it scales with you); the 5th-level option is a fixed
 * 2d8 necrotic ranged spell attack for a charge. The staff's other spells are casts: DDB's item
 * spells or the ones read from the description. Spending the last charge calls for a d20.
 */
export default class GraspingStaff extends DDBEnricherData {

  static CHILL_TOUCH_5TH = "Chill Touch (5th Level)";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemCantripAttack(GraspingStaff.CHILL_TOUCH_5TH, { dice: 2, denomination: 8, damageType: "necrotic", charges: 1, range: "120" }),
      lastChargeCheck("After spending the last charge; on a 1, the staff turns to ash and 2d6 hostile Tiny undead crawling hands appear (destroy it manually)"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [chillTouchAttackEffect([GraspingStaff.CHILL_TOUCH_5TH])];
  }

}
