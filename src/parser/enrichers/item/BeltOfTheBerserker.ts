import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Belt of the Berserker (Northlands Worldbook). Foolhardy Rage, chosen as you Rage: an extra Bonus
 * Action each turn to extend the Rage or Dash, +1 to your Rage Damage, and Reckless Attack every turn
 * or the Rage ends. The parsed Bonus Action utility becomes the activation, with the +1 as a
 * melee-weapon damage bonus effect gated on the raging status; the extra Bonus Action and the Reckless Attack
 * requirement are by hand.
 */
export default class BeltOfTheBerserker extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Foolhardy Rage",
      activationType: "special",
      activationCondition: "You activate your Rage class feature and choose to use Foolhardy Rage",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "10", special: "While your Rage lasts" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Foolhardy Rage",
      changes: [
        DDBEnricherData.ChangeHelper.ruleBonusChange("damage", "1", {
          // only while the Rage effect's raging status lasts, as a Rage can end before the 10 minutes
          conditions: [...DDBEnricherData.ChangeHelper.MELEE_WEAPON_ATTACK_FILTER, DDBEnricherData.ChangeHelper.statusFilter("raging")],
        }),
      ],
      options: {
        transfer: false,
        durationSeconds: 600,
        description: "While Raging: an extra Bonus Action each turn, usable only to extend your Rage or to Dash (Dashing with it means you can't Dash again that turn), and +1 to your Rage Damage. You must use Reckless Attack on each of your turns or your Rage ends. Delete this effect when the Rage ends.",
      },
    }];
  }

}
