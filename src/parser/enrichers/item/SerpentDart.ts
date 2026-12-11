import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { activityDuration, specialRange } from "../data/ActivityShapes";

/**
 * Serpent Dart (The Griffon's Saddlebag: Book One): once per dawn (DDB's use) a Bonus Action coats the
 * dart in poison for 1 minute or until a hit (Coat in Venom). The creature hit makes a DC 13
 * Constitution save or takes an extra 2d8 Poison damage and is Poisoned for 1 minute (Serpent Venom,
 * DDB's save, its use moved to the coating).
 */
export default class SerpentDart extends WeaponProperties {

  static VENOM = "Serpent Venom";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemFeature("Coat in Venom", {
        activationType: "bonus",
        condition: "Coat the dart with thick, emerald green poison. It lasts for 1 minute or until an attack with the dart hits a creature",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1" }),
      })),
      offMidiHitPath(itemProperty(SerpentDart.VENOM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "An attack with the coated dart hits a creature. Apply Poisoned only on a failure",
        save: { ability: ["con"], dc: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "poison" })],
        range: specialRange("The creature hit"),
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Serpent Dart: Poisoned",
      activityMatch: SerpentDart.VENOM,
      statuses: ["Poisoned"],
      options: {
        transfer: false,
        durationSeconds: 60,
        description: "Poisoned for 1 minute by the serpent dart's venom.",
      },
    }];
  }

}
