import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { itemActivity, itemProperty } from "./_ItemActivities";

/**
 * Tinkertop Boltblaster 1000 (Tal'Dorei Campaign Setting Reborn): a +1 hand crossbow (DDB's). Rolling a
 * 20 lets you make another attack with it after resolving the critical hit (Second Bolt); rolling a 1
 * makes you succeed on a DC 14 Dexterity save or take 1d6 piercing as its gears spring loose.
 */
export default class TinkertopBoltblaster1000 extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // the crossbow's normal and long range, so a long shot keeps its Disadvantage
    const range = ((this.ddbParser as DDBItem | undefined)?.data?.system as { range?: { value?: number | null; long?: number | null } } | undefined)?.range;
    return [
      itemActivity("Second Bolt", DDBEnricherData.ACTIVITY_TYPES.ATTACK, {
        data: {
          attack: { ability: "", bonus: "", flat: false, type: { value: "ranged", classification: "weapon" } },
          damage: { includeBase: true, parts: [] },
          duration: { value: "", units: "inst", special: "", override: true },
          // a property of the attuned crossbow; attacks are otherwise left usable unattuned
          visibility: { requireMagic: true } as I5eActivity["visibility"],
        },
      }, {
        activationOverride: { type: "special", value: null, condition: "You roll a 20 on an attack roll with this weapon: after resolving the critical hit" },
        rangeOverride: { override: true, value: `${range?.value ?? 30}`, long: range?.long ?? 120, units: "ft", special: "" },
        targetOverride: { override: true, affects: { count: "1", type: "creature", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
      }),
      itemProperty("Springing Gears", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "14" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "piercing" })],
        onSave: "none",
        condition: "You roll a 1 on an attack roll with this weapon",
        selfTarget: true,
        range: { value: null, units: "self" },
        data: { duration: { value: "", units: "inst", special: "", override: true } as I5eActivity["duration"] },
      }),
    ];
  }

}
