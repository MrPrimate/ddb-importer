import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";

/**
 * Breastplate of the Morning Light (The Griffon's Saddlebag: Book One): +1 AC (DDB's). Once per dawn
 * (DDB's use), a Magic action flashes radiant light: every other creature within 30 feet makes a DC
 * 15 Constitution save or is Blinded until the end of its next turn (Flash of Morning Light, no
 * damage). Undead in the area make the save with Disadvantage (by hand) and also take 2d8 radiant
 * damage, half on a success: they roll on a separate save (Flash of Morning Light (Undead)) that the
 * flash's use covers.
 */
export default class BreastplateOfTheMorningLight extends DDBEnricherData {

  static FLASH = "Flash of Morning Light";

  static UNDEAD = "Flash of Morning Light (Undead)";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BreastplateOfTheMorningLight.FLASH,
      activationType: "action",
      activationCondition: "Every other creature within 30 feet that is not Undead. Undead in the area use Flash of Morning Light (Undead) instead",
      overrideActivation: true,
      removeDamageParts: true,
      data: {
        range: { override: true, value: null, units: "self", special: "" },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "Every other creature in the area that is not Undead" },
          template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { onSave: "none" },
        // the radius holds both groups: midi asks which creatures each activity takes
        midiProperties: { confirmTargets: "always" },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(BreastplateOfTheMorningLight.UNDEAD, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "radiant" })],
        onSave: "half",
        activationType: "special",
        condition: "Part of the same flash, for the Undead within 30 feet (it spends nothing more): they have Disadvantage on the save",
        template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        range: { value: null, units: "self" },
        data: {
          duration: { value: "", units: "inst", special: "", override: true },
          midiProperties: { confirmTargets: "always" },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Breastplate of the Morning Light: Blinded",
      activitiesMatch: [BreastplateOfTheMorningLight.FLASH, BreastplateOfTheMorningLight.UNDEAD],
      statuses: ["Blinded"],
      options: {
        transfer: false,
        expiry: "targetEnd",
        description: "Blinded until the end of this creature's next turn.",
      },
    }];
  }

}
