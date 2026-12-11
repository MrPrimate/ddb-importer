import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { specialRange } from "../data/ActivityShapes";

/**
 * Spiderbite Daggers (The Griffon's Saddlebag: Book One): a pair of daggers. Hitting the same creature
 * with both on your turn forces a DC 13 Constitution save: 2d4 Poison damage and Poisoned until the end of
 * its next turn on a failure (Venomous Bite, in place of DDB's generic save).
 */
export default class SpiderbiteDaggers extends WeaponProperties {

  static BITE = "Venomous Bite";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty(SpiderbiteDaggers.BITE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You hit the same creature with both daggers on your turn. Apply Poisoned only on a failure",
        save: { ability: ["con"], dc: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["poison"] })],
        onSave: "none",
        range: specialRange("The creature hit"),
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Spiderbite Daggers: Poisoned",
      activityMatch: SpiderbiteDaggers.BITE,
      statuses: ["Poisoned"],
      options: {
        transfer: false,
        durationSeconds: 12,
        expiry: "targetEnd",
        description: "Poisoned until the end of your next turn by the daggers' venom.",
      },
    }];
  }

}
