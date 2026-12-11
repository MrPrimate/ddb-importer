import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll } from "../data/ActivityShapes";

/**
 * Rod of the Magicycle (The Griffon's Saddlebag: Book Two): an action twists the handles to form a
 * two-wheeled vehicle (Form the Magicycle) or return it to rod form (Rod Form). Its statistics and
 * hit points are tracked by hand; it regains 1d8 hit points for every 8 hours in rod form or unmoved
 * (Magicycle Repair, a roll; DDB healed the wielder), and at 0 hit points it reverts and is unusable
 * for 5 days. Riding it, your reaction gives Advantage on a Dexterity save and on a success lets you
 * drive it up to 20 feet (Evasive Ride).
 */
export default class RodOfTheMagicycle extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Form the Magicycle", {
        activationType: "action",
        condition: "Twist the handles: an unearthly roar audible out to 100 feet, and the rod becomes a Medium magicycle beneath you or in an unoccupied space within 5 feet. AC 14 (17 while moving), 40 hit points, speed 60 feet (100 feet after 600 feet in a straight line, until it turns sharply, slows or stops). It reverts underwater, or at 0 hit points, after which it can't be used for 5 days. One Small or Medium driver; carries 300 pounds (one Medium creature or two smaller ones). A prone magicycle needs a creature's action to right it",
      }),
      itemFeature("Rod Form", {
        activationType: "action",
        condition: "Twist the handles again to return the magicycle to rod form",
      }),
      itemFeature("Evasive Ride", {
        activationType: "reaction",
        condition: "You make a Dexterity saving throw while riding the magicycle: gain Advantage on the roll. On a success, drive it up to 20 feet as part of the reaction, and if that takes you out of the effect's area, you take no damage instead of half. On a failure, you and the magicycle fall prone",
      }),
      itemFeature("Magicycle Repair", {
        condition: "For every uninterrupted 8 hours the magicycle spends in rod form or unmoved, it regains the rolled hit points (track them by hand)",
        roll: activityRoll({ formula: "1d8", name: "Hit Points Regained" }),
      }),
    ];
  }

}
