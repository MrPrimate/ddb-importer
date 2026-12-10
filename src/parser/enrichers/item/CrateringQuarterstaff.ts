import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Cratering Quarterstaff (The Griffon's Saddlebag: Book One): a +1 quarterstaff (DDB's bonus) needing
 * Strength 17 to wield well. 5 charges, 1d4 + 1 back at dawn (DDB's). Once on each of your turns,
 * right after an attack roll with it, a charge (no action) slams a 10-foot cone toward the target:
 * DC 16 Dexterity, 1d8 bludgeoning and 1d8 fire, half on a success, the target rolling with
 * Disadvantage (Cratering Slam, in place of the parse's action save).
 */
export default class CrateringQuarterstaff extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [itemProperty("Cratering Slam", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["dex"], formula: "16" },
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "bludgeoning" }),
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "fire" }),
      ],
      onSave: "half",
      charges: "1",
      condition: "Once on each of your turns, immediately after you make an attack roll with the staff: a cone toward the attack's target, which has Disadvantage on the save",
      template: { count: "", contiguous: false, type: "cone", size: "10", width: "", height: "", units: "ft" },
      range: { value: null, units: "self" },
      noeffect: true,
      data: {
        duration: instantDuration(),
        midiProperties: { otherActivityCompatible: false },
      },
    })];
  }

}
