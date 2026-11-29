import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemProperty } from "./_ItemActivities";

/**
 * Polymorph Blade (Lost Laboratory of Kwalish), one record per sword: on a 20 on the attack roll
 * the creature makes a DC 15 Wisdom save or is polymorphed into the form a d20 picks from the
 * item's table. The curse turns a 1 on the attack roll on you, with no save, for 1 hour. The save,
 * the cursed polymorph and the table roll are activities; the transformation is applied by hand.
 */
export default class PolymorphBlade extends DDBEnricherData {

  // the parse reads a duration from the property text onto the weapon attack
  override get activity(): IDDBActivityData {
    return { primaryOnly: true, data: { duration: { value: "", units: "inst", special: "", override: true } } };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Polymorph Strike", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        condition: "You roll a 20 on an attack roll against a creature; on a failure roll New Form. It is immune if immune to the weapon's damage type, a shapechanger, or has legendary actions",
        save: { ability: ["wis"], formula: "15" },
        range: { value: "5", units: "ft" },
        noeffect: true,
        data: { duration: { value: "1", units: "hour", special: "", override: true } },
      }),
      itemActivity("Curse: Polymorph", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "While cursed, you roll a 1 on an attack roll with this weapon: you are polymorphed into the form New Form rolls",
        data: { duration: { value: "1", units: "hour", special: "", override: true } },
      }),
      itemActivity("New Form", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "A polymorph from the blade: read the form from the item's table",
        data: { roll: { formula: "1d20", prompt: false, visible: true, name: "New Form" }, duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

}
