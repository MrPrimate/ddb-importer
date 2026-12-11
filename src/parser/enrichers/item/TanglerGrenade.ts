import DDBEnricherData from "../data/DDBEnricherData";
import { feetRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Tangler Grenade (Waterdeep: Dungeon of the Mad Mage): thrown at a point up to 60 feet away as an
 * action; each creature within 10 feet of it makes a DC 15 Dexterity save or is restrained by webs
 * for up to an hour. The parse found the save, the Restrained effect and the DC 20 Strength
 * (Athletics) escape check, but aimed the save at one creature with no range.
 */
export default class TanglerGrenade extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      primaryOnly: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
