import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal, itemProperty } from "./_ItemActivities";
import { activityRange, activityRoll, feetRange, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Warmind Wand (The Griffon's Saddlebag: Book One): 7 charges, 1d6 + 1 back at dawn (DDB's), in place of
 * DDB's single utility:
 * - Forced Endurance: a Reaction and 2 charges when an ally within 30 feet who can see or hear you drops
 *   to 0 Hit Points without dying: it drops to 1 instead, once per creature until it finishes a Long Rest.
 * - Form Ranks: a Magic action and 1 charge give an ally 2d4 + 2 Temporary Hit Points, and it can use its
 *   Reaction to move up to half its Speed without provoking Opportunity Attacks.
 * - Unyielding Critical: a Reaction and 1 charge when an ally within 30 feet scores a Critical Hit add
 *   2d4 to its damage roll.
 * - Warband Strike: replacing one of your attacks and 1 charge, a willing creature that can see or hear
 *   you uses its Reaction to make one attack with a weapon or an Unarmed Strike.
 * Expending the last charge calls for a d20, a 1 leaving a nonmagical sword hilt (Last Charge).
 */
export default class WarmindWand extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const inst = { duration: instantDuration() } as Partial<I5eActivity>;
    const ally = activityRange({ units: "ft", value: "30", special: "An ally who can see or hear you" });
    return [
      itemFeature("Forced Endurance", {
        activationType: "reaction",
        charges: "2",
        range: feetRange("30"),
        targetCreature: true,
        condition: "An ally within 30 feet who can see or hear you is reduced to 0 Hit Points but not killed outright: it drops to 1 Hit Point instead. A creature can't benefit again until it finishes a Long Rest",
      }),
      itemHeal("Form Ranks", DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "2", types: ["temphp"] }), {
        activationType: "action",
        condition: "Choose an ally who can see or hear you: it can also use its Reaction to move up to half its Speed without provoking Opportunity Attacks",
        range: specialRange("An ally who can see or hear you"),
        charges: "1",
        data: inst,
      }),
      itemProperty("Unyielding Critical", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "reaction",
        condition: "An ally within 30 feet who can see or hear you scores a Critical Hit: add the roll to its damage roll, in the attack's damage type",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4 })],
        range: ally,
        charges: "1",
        noeffect: true,
        data: inst,
      }),
      itemFeature("Warband Strike", {
        charges: "1",
        targetCreature: true,
        rangeSpecial: "A willing creature who can see or hear you",
        condition: "When you take the Attack action on your turn, replace one of your attacks: the chosen creature can immediately use its Reaction to make one attack with a weapon or an Unarmed Strike",
      }),
      itemFeature("Last Charge", {
        condition: "You expend the wand's last charge: on a 1, its magic escapes in a small gasp, leaving a nonmagical sword hilt",
        roll: activityRoll({ formula: "1d20", name: "Last Charge" }),
      }),
    ];
  }

}
