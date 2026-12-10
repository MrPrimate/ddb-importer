import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Cinnabar Rapier (The Griffon's Saddlebag: Book One): 10 charges, 1d8 + 2 back at dawn (DDB's). On a
 * hit you can spend charges for an extra 1d4 poison damage each (Poisoned Strike, a damage roll after
 * the hit, so a miss spends nothing: a charge per die by consumption scaling, in place of DDB's
 * restricted attack).
 */
export default class CinnabarRapier extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [offMidiHitPath(itemProperty("Poisoned Strike", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, type: "poison", scalingMode: "whole", scalingNumber: 1 })],
      condition: "When you hit a creature, spend 1 or more charges: an extra 1d4 Poison damage per charge (set the scaling to the charges spent)",
      range: { value: null, units: "spec", special: "The creature you hit" },
      charges: "1",
      scalingMax: "@item.uses.value",
      noeffect: true,
      data: { duration: instantDuration() },
    }))];
  }

}
