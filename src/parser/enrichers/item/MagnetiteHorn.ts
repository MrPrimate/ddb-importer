import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityRoll, specialDuration } from "../data/ActivityShapes";

/**
 * Magnetite Horn (Heliana's Guide to Monster Hunting: Part 1): a Reaction against a weapon attack made
 * with a ferrous weapon or ammunition, by where the horn is socketed. On a held weapon, Parry gives +1
 * AC against that attack (an effect to remove after it); on a worn item, Intercept rolls a d20 to take
 * an attack aimed at a creature within 5 feet, becoming its target on 11 or higher.
 */
export default class MagnetiteHorn extends DDBEnricherData {

  static PARRY = "Magnetic Parry (Socketed Weapon)";

  override get activity(): IDDBActivityData {
    return {
      name: MagnetiteHorn.PARRY,
      activationType: "reaction",
      activationCondition: "You are hit by a weapon attack made with a ferrous weapon or ammunition you can see, while you hold the socketed weapon",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: specialDuration("Against the triggering attack") },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Magnetic Intercept (Socketed Worn Item)", {
        activationType: "reaction",
        condition: "A creature within 5 feet of you is targeted by a weapon attack made with a ferrous weapon or ammunition, while you wear the socketed item: on 11 or higher you become the target instead",
        roll: activityRoll({ formula: "1d20", name: "Intercept" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Magnetic Parry",
      activityMatch: MagnetiteHorn.PARRY,
      options: { transfer: false, durationSeconds: null, expiry: null, description: "+1 AC against the triggering attack. Remove this effect after it." },
      changes: [DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus")],
    }];
  }

}
