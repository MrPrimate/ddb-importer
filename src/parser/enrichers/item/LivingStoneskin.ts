import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Living Stoneskin (Frontiers of Eberron: Quickstone): DDB's +1 plate and its Bludgeoning,
 * Piercing and Slashing Resistance stand. Harden applies Petrified until the end of your next turn
 * when one damage roll deals you 20 or more of those types after Resistance. Feed the Armor, after
 * each Long Rest, is the choice of half your remaining Hit Dice (round up) or 1 Exhaustion level.
 */
export default class LivingStoneskin extends DDBEnricherData {

  static HARDEN = "Harden";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(LivingStoneskin.HARDEN, {
        condition: "You take 20 or more Bludgeoning, Piercing or Slashing damage from one damage roll, after Resistance",
        duration: specialDuration("Until the end of your next turn"),
        effects: true,
      }),
      itemFeature("Feed the Armor", {
        activationType: "longRest",
        condition: "Immediately after you finish a Long Rest: spend half your remaining Hit Dice (round up), or gain 1 Exhaustion level",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Living Stoneskin: Hardened",
      activityMatch: LivingStoneskin.HARDEN,
      statuses: ["Petrified"],
      options: { transfer: false, durationSeconds: null, expiry: "sourceEnd", description: "Petrified until the end of your next turn." },
    }];
  }

}
