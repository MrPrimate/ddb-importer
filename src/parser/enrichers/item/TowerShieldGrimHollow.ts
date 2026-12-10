import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, selfRange } from "../data/ActivityShapes";

/**
 * Tower Shield (Grim Hollow): +3 AC, Speed reduced by 10 feet while wielded (a transfer effect, so
 * only while equipped), and an action to set it: Three-Quarters Cover and a Speed of 0 that can't be
 * increased until the start of your next turn. DDB's Strength 15 requirement is kept.
 */
export default class TowerShieldGrimHollow extends DDBEnricherData {

  static SET = "Set the Tower Shield";

  override get activity(): IDDBActivityData {
    return {
      name: TowerShieldGrimHollow.SET,
      activationType: "action",
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
        duration: activityDuration({ units: "round", value: "1", special: "Until the start of your next turn" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tower Shield",
        options: {
          transfer: true,
          // the item text's "until the start of your next turn" belongs to the Set action
          durationSeconds: null,
          expiry: null,
          description: "Your Speed is reduced by 10 feet while you wield the Tower Shield.",
        },
        changes: [DDBEnricherData.ChangeHelper.movementBonusChange("-10")],
      },
      {
        name: "Tower Shield: Set",
        activityMatch: TowerShieldGrimHollow.SET,
        statuses: ["coverThreeQuarters"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "turnStart",
          description: "You have Three-Quarters Cover, and your Speed is 0 and can't be increased, until the start of your next turn.",
        },
        changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 90)],
      },
    ];
  }

}
