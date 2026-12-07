import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Galepierce Weapons (The Griffon's Saddlebag: Book One): thrown weapons whose normal and long ranges
 * are doubled (each weapon record's range, DDB's base 20/60 or 30/120 becomes 40/120 or 60/240). Their
 * ranged attacks ignore air-based hindrances such as fog and high winds (text). The family root keeps
 * DDB's description utility.
 */
export default class GalepierceWeapons extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const data = (enricher as DDBEnricherData).data as { type?: string; system?: { range?: { value?: number | null; long?: number | null } } };
        const range = data.system?.range;
        if (data.type !== "weapon" || !range) return;
        if (range.value) range.value *= 2;
        if (range.long) range.long *= 2;
      },
    };
  }

}
