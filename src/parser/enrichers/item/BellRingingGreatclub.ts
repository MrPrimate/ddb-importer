import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Bell-Ringing Greatclub (Northlands Worldbook). On a Critical Hit you can give up the critical's
 * extra damage to Stun the target until the start of your next turn (Ringing Blow); the extra dice
 * are left out by hand, by rolling the damage as a normal hit.
 */
export default class BellRingingGreatclub extends DDBEnricherData {

  static BLOW = "Ringing Blow";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(BellRingingGreatclub.BLOW, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        condition: "You score a Critical Hit with this Greatclub: the target is Stunned until the start of your next turn, instead of taking the Critical Hit's extra damage (roll the damage as a normal hit)",
        range: { value: "5", units: "ft" },
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Ringing Blow: Stunned",
      activityMatch: BellRingingGreatclub.BLOW,
      statuses: ["Stunned"],
      options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Stunned by the Bell-Ringing Greatclub until the start of the wielder's next turn." },
    }];
  }

}
