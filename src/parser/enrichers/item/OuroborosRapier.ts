import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { activityDuration, instantDuration } from "../data/ActivityShapes";

/**
 * Ouroboros Rapier (The Griffon's Saddlebag: Book One): a +1 rapier. An 8 on its damage die deals the
 * target an extra 1d8 Poison damage (Coiling Venom), and a 20 on the d20 forces a DC 15 Constitution
 * save: 3d6 Poison damage and Poisoned for 1 minute on a failure, half damage only on a success
 * (Ouroboros Bite).
 */
export default class OuroborosRapier extends WeaponProperties {

  static BITE = "Ouroboros Bite";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty("Coiling Venom", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "You roll an 8 on the damage die for an attack with the rapier",
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "poison" })],
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: instantDuration() },
      })),
      offMidiHitPath(itemProperty(OuroborosRapier.BITE, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on the d20 for an attack roll with the rapier against a creature",
        save: { ability: ["con"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "poison" })],
        onSave: "half",
        range: { value: null, units: "spec", special: "The creature hit" },
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      })),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Ouroboros Rapier: Poisoned",
      activityMatch: OuroborosRapier.BITE,
      statuses: ["Poisoned"],
      options: { transfer: false, durationSeconds: 60, description: "Poisoned for 1 minute by the rapier's bite." },
    }];
  }

}
