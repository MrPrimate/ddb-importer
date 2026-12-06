import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, itemCastSpellName, setItemCastSpellSlot } from "./_ItemActivities";

/**
 * Orelia's Tome of Beast Familiars (The Griffon's Saddlebag: Book Two, attunement by a wizard): you
 * always have find familiar prepared, not counting against your prepared spells: a cast in your
 * spellbook spending your spell slots (1st level or higher), keeping its components. From a 2nd-level
 * slot the familiar can take stronger beast forms (CR 1/8 at 2nd, 1/4 at 3rd or 4th, 1/2 at 5th or
 * 6th, 1 at 7th or 8th, 2 at 9th), each slot level above 1st costing 10 gp more in components (the
 * cast's condition). Your familiar vanishes if the attunement ends. DDB's utility stays.
 */
export default class OreliasTomeOfBeastFamiliars extends DDBEnricherData {

  static SPELL = "Find Familiar";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [itemCast(OreliasTomeOfBeastFamiliars.SPELL)];
  }

  override async cleanup(): Promise<void> {
    setItemCastSpellSlot(this.data, { [OreliasTomeOfBeastFamiliars.SPELL]: 1 });
    for (const activity of Object.values(this.data.system?.activities ?? {}) as I5eActivity[]) {
      if (activity.type !== "cast" || itemCastSpellName(activity) !== OreliasTomeOfBeastFamiliars.SPELL) continue;
      // your own prepared spell: its components apply, as a cast the importer builds ignores them
      foundry.utils.setProperty(activity, "spell.properties", []);
      foundry.utils.setProperty(activity, "activation", {
        type: "hour",
        value: 1,
        condition: "Prepared from the tome. From a 2nd-level slot the familiar can be a beast of CR 1/8 (2nd), 1/4 (3rd-4th), 1/2 (5th-6th), 1 (7th-8th) or 2 (9th), and each slot level above 1st adds 10 gp of material components",
        override: true,
      });
    }
  }

}
