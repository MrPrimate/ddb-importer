import WeaponProperties from "./_WeaponProperties";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Battlement Bow (The Griffon's Saddlebag: Book One), the "Varies" root and each bow and crossbow
 * record (the name hint): a ranged hit raises a barrier between you and that creature until the start
 * of your next turn, giving you Half Cover against its ranged attacks and effects originating from it;
 * hitting another creature moves the barrier (Barrier, on the root too in place of its stray utility,
 * the cover by hand as it applies against one creature only).
 */
export default class BattlementBow extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const barrier = itemFeature("Barrier", {
      condition: "You hit a creature with a ranged attack using the bow: until the start of your next turn you have Half Cover (+2 to AC and Dexterity saving throws) against that creature's ranged attacks and effects originating from it. Hitting a different creature moves the barrier to it",
      duration: specialDuration("Until the start of your next turn"),
    });
    // it follows only some hits; midi would otherwise run it on every one
    foundry.utils.setProperty(barrier, "overrides.midiOtherActivityCompatible", false);
    return [barrier];
  }

}
