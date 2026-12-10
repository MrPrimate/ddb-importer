import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemFeature, itemProperty, offMidiHitPath } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Phase Axe (The Griffon's Saddlebag: Book One): a +1 battleaxe with the Thrown property, range 20/60
 * (set: DDB's record has 5 feet). The first time on your turn you hit with a ranged attack using it, a
 * creature within 10 feet of the target makes a DC 15 Dexterity save or takes 1d8 Force damage (Phase
 * Burst). A Bonus Action returns it to your hand from within 60 feet, phasing through obstacles up to 5
 * feet thick that aren't lead (Recall the Axe).
 */
export default class PhaseAxe extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      offMidiHitPath(itemProperty("Phase Burst", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "The first time on your turn you hit a target with a ranged attack roll using the axe: another creature within 10 feet of that target",
        save: { ability: ["dex"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "force" })],
        range: { value: null, units: "spec", special: "A creature within 10 feet of the target hit" },
        data: { duration: instantDuration() },
      })),
      offMidiHitPath(itemFeature("Recall the Axe", {
        activationType: "bonus",
        condition: "You can see the axe within 60 feet: it returns to your outstretched hand, phasing through any obstacle no more than 5 feet thick and not made of lead. Restore the quantity a throw spent by hand",
        range: { value: "60", units: "ft" },
      })),
    ];
  }

  override get override(): IDDBOverrideData {
    if (this.stopDefaultActivity) return {};
    return { data: { system: { range: { value: 20, long: 60, units: "ft" } } } };
  }

}
