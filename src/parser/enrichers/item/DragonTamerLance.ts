import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { dropCastFallbacks, itemProperty, offMidiHitPath, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Dragon Tamer Lance (The Griffon's Saddlebag: Book One): a +1 lance (DDB's bonus); you know Draconic
 * while attuned. 8 charges, 1d4 + 4 back at dawn (DDB's). On a hit a charge adds 3d6 acid, cold, fire,
 * lightning or poison damage, and a second charge 1d6 more with the target unable to take Reactions
 * until the start of its next turn (Draconic Charge, a damage roll after the hit with consumption
 * scaling to 2, in place of DDB's restricted attacks); a Dragon hit this way makes a DC 17 Wisdom save
 * or is Frightened until the start of your next turn (Dragon Dread). Once per dawn it casts find steed
 * (DDB's cast), a wyrmling costing charges equal to its CR (by hand). The charge's Advantage and
 * follow-up attack are by hand.
 */
export default class DragonTamerLance extends WeaponProperties {

  static STEED_CONDITION = "While holding the lance. A dragon wyrmling instead costs charges equal to its CR (2 at most), of your alignment toward Good or Evil; it counts as one size larger as a mount and can't use its breath weapon";

  static DREAD = "Dragon Dread";

  get itemActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty("Draconic Charge", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, types: ["acid", "cold", "fire", "lightning", "poison"], scalingMode: "whole", scalingNumber: 1 })],
        condition: "When you hit, spend a charge: an extra 3d6 of your choice of type. A second charge (scaling 2) adds 1d6 of the same type, and the target can't take Reactions until the start of its next turn",
        range: { value: null, units: "spec", special: "The creature you hit" },
        charges: "1",
        scalingMax: "2",
        noeffect: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      })),
      itemProperty(DragonTamerLance.DREAD, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["wis"], formula: "17" },
        condition: "A Dragon you hit with Draconic Charge",
        range: { value: null, units: "spec", special: "The Dragon you hit" },
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
          midiProperties: { otherActivityCompatible: false },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    return [{
      name: "Dragon Tamer Lance: Frightened",
      activityMatch: DragonTamerLance.DREAD,
      statuses: ["Frightened"],
      options: {
        transfer: false,
        expiry: "sourceStart",
        description: "Frightened until the start of the lance wielder's next turn.",
      },
    }];
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks([{ spell: "Find Steed", activation: { type: "action", value: 1, condition: DragonTamerLance.STEED_CONDITION } }])
      .map(offMidiHitPath);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [...this.itemActivities, ...this.castFallbackActivities];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Find Steed": { activation: { type: "action", value: 1, condition: DragonTamerLance.STEED_CONDITION } },
    });
    dropCastFallbacks(this, ["Find Steed"]);
  }

}
