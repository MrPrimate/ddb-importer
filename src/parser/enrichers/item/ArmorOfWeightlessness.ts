import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { bonusActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Armor of Weightlessness (The Book of Many Things), every armor record (the hint): 5 charges (1d4 + 1
 * at dawn, DDB's); as a bonus action, jump (1 charge) or levitate (2 charges) on yourself, each cast
 * DDB's item spell or the one read from the description. The parse made one bonus action utility
 * spending a charge.
 */
export default class ArmorOfWeightlessness extends DDBEnricherData {

  static SPELLS: Record<string, number> = { "Jump": 1, "Levitate": 2 };

  override get stopDefaultActivity(): boolean {
    return true;
  }

  /** The casts: their charges, a bonus action, on yourself. */
  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, Object.entries(ArmorOfWeightlessness.SPELLS).map(([spell, charges]) => ({ spell, charges })));
    const self = {
      activation: bonusActivation("While wearing the armor: targeting yourself"),
      range: { value: "", units: "self" },
      target: targetPatch({
        type: "self",
        count: "",
        choice: false,
        special: "",
        template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
      }),
    } as const;
    setItemCastDetails(this.data, Object.fromEntries(Object.keys(ArmorOfWeightlessness.SPELLS).map((spell) => [spell, self])));
  }

}
