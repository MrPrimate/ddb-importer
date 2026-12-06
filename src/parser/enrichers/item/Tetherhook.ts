import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, weaponRange } from "./_ItemActivities";

/**
 * Tetherhook (Heliana's Guide to Monster Hunting: Part 1): Hookpull, a Bonus Action right after you hit
 * a target no more than one size larger, contests your Strength (Athletics) against its Athletics or
 * Acrobatics (by hand); a hooked creature can't move further away, and the same or a later Bonus
 * Action pulls it 5 feet closer (Pull).
 */
export default class Tetherhook extends DDBEnricherData {

  static HOOK = "Hookpull";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(Tetherhook.HOOK, {
        activationType: "bonus",
        condition: "Immediately after you hit a target no more than one size larger than you: contest your Strength (Athletics) against its Strength (Athletics) or Dexterity (Acrobatics). It escapes with the same contest as an action",
        targetCreature: true,
        range: weaponRange(this),
        effects: true,
      }),
      itemFeature("Pull", {
        activationType: "bonus",
        condition: "As part of Hookpull, or on a later turn while it stays hooked: pull the creature (or an unfixed object you hit that you can lift) 5 feet closer",
        targetCreature: true,
        range: weaponRange(this),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Hooked",
      activityMatch: Tetherhook.HOOK,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "You can't move further away from the tetherhook's wielder. Ends if the wielder releases the tether with both hands, or you escape with an action (a contested check).",
      },
    }];
  }

}
