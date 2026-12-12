import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { damagePatch, feetRange, permanentDuration, specialRange } from "../data/ActivityShapes";

/**
 * Raven's Slumber (Tal'Dorei Campaign Setting Reborn): the pendant is an improvised weapon for a melee
 * or ranged attack against a Large or smaller creature; on a hit it makes a DC 10 Wisdom save (a
 * willing creature can fail) or is trapped inside, one creature at a time (the parsed save, retimed).
 * A bonus action releases it within 5 feet. A companion granted by your features, or a tamed beast,
 * dropping to 0 hit points within 100 feet is drawn in and stabilized, if the pendant is empty.
 */
export default class RavensSlumber extends DDBEnricherData {

  static TRAP = "Trap in the Pendant";

  override get activity(): IDDBActivityData {
    return {
      name: RavensSlumber.TRAP,
      activationType: "special",
      activationCondition: "You hit a Large or smaller creature with an improvised weapon attack using the pendant, which holds no creature; a willing creature can fail the save",
      noConsumeTargets: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: specialRange("The creature you hit"),
        duration: permanentDuration(),
        damage: damagePatch({ onSave: "none", parts: [] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Release", {
        activationType: "bonus",
        condition: "Release the held creature to an unoccupied space within 5 feet of you",
        range: feetRange("5"),
      }),
      itemFeature("Shelter Companion", {
        condition: "Your companion (granted by a feature) or tamed beast is reduced to 0 hit points within 100 feet and the pendant is empty: it is drawn in and stabilized",
        range: feetRange("100"),
        targetCreature: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Raven's Slumber: Trapped",
      activityMatch: RavensSlumber.TRAP,
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Trapped within the Raven's Slumber pendant: aware of the passage of time, seeing the world outside as if through a window, until released." },
    }];
  }

}
