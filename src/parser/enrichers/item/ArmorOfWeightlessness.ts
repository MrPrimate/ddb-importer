import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Armor of Weightlessness (The Book of Many Things), every armor record (the hint): 5 charges (1d4 + 1
 * at dawn, DDB's); as a bonus action, jump (1 charge) or levitate (2 charges) on yourself. The parse
 * made one bonus action utility spending a charge.
 */
export default class ArmorOfWeightlessness extends DDBEnricherData {

  static SPELLS: Record<string, number> = { "Jump": 1, "Levitate": 2 };

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return Object.entries(ArmorOfWeightlessness.SPELLS)
      .filter(([spell]) => !shipped.includes(spell))
      .map(([spell, charges]) => itemCast(spell, { charges }));
  }

  /** The casts, built or shipped: their charges, a bonus action, on yourself. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, Object.entries(ArmorOfWeightlessness.SPELLS).map(([spell, charges]) => ({ spell, charges })));
    const self = {
      activation: { type: "bonus", value: 1, condition: "While wearing the armor: targeting yourself" },
      range: { value: "", units: "self" },
      target: { affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" } },
    } as const;
    setItemCastDetails(this.data, Object.fromEntries(Object.keys(ArmorOfWeightlessness.SPELLS).map((spell) => [spell, self])));
  }

}
