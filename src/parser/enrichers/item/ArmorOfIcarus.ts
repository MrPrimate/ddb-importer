import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Armor of Icarus (The Griffon's Saddlebag: Book Two): +1 AC (DDB's). 6 charges, regaining 1d4 + 2
 * at dawn: an action and a charge unfurl the wings to fly up to 60 feet in a straight line toward
 * bright light you can see, without provoking opportunity attacks; until you touch the ground you
 * fall 30 feet a round with a 30-foot gliding flying speed and take no falling damage.
 */
export default class ArmorOfIcarus extends DDBEnricherData {

  static WINGS = "Unfurl the Wings";

  override get activity(): IDDBActivityData {
    return {
      name: ArmorOfIcarus.WINGS,
      activationCondition: "Fly up to 60 feet in a straight line toward a point of bright light you can see, without provoking opportunity attacks",
      overrideActivation: true,
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you touch the ground"),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Armor of Icarus: Gliding",
        activityMatch: ArmorOfIcarus.WINGS,
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.movement.speeds.fly")],
        options: {
          transfer: false,
          durationSeconds: null,
          description: "You fall 30 feet per round and can glide horizontally with a 30-foot flying speed (not upward), and take no falling damage on landing. Remove this effect when you touch the ground.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6", [{ period: "dawn", type: "formula", formula: "1d4 + 2" }]);
  }

}
