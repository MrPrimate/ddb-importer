import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange, specialDuration } from "../data/ActivityShapes";

/**
 * Inescapable Lash (Tal'Dorei Campaign Setting Reborn): a +1 whip (DDB's) with a reach of 20 feet.
 * After a hit you can try to grapple the target as a bonus action; while it is grappled by the whip,
 * an action pulls it up to 20 feet toward you or Restrains it until you let go, escaped with a
 * Strength (Athletics) or Dexterity (Acrobatics) check against 8 + your proficiency bonus + Strength
 * modifier as an action.
 */
export default class InescapableLash extends DDBEnricherData {

  static BIND = "Pull or Bind";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const reach = feetRange("20");
    return [
      itemFeature("Lash Grapple", {
        activationType: "bonus",
        condition: "You hit a creature or object with the whip: attempt to grapple it",
        range: reach,
        targetCreature: true,
      }),
      itemFeature(InescapableLash.BIND, {
        activationType: "action",
        condition: "While the whip grapples a creature: pull it up to 20 feet toward you, or Restrain it until you let go (escape: an action and a Strength (Athletics) or Dexterity (Acrobatics) check against 8 + your proficiency bonus + Strength modifier)",
        range: reach,
        targetCreature: true,
        duration: specialDuration("Until you let go of the whip"),
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Inescapable Lash: Restrained",
      activityMatch: InescapableLash.BIND,
      statuses: ["Restrained"],
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Restrained by the Inescapable Lash until its wielder lets go. Escape with an action and a Strength (Athletics) or Dexterity (Acrobatics) check against the wielder's 8 + proficiency bonus + Strength modifier." },
    }];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.range.reach", 20);
      },
    };
  }

}
