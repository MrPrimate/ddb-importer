import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Bell of Resonance (Obojima: Tales from the Tall Grass): once per dawn, ringing the bell as an action
 * makes every creature wielding a metal weapon within 30 feet of it make a DC 14 Strength save,
 * dropping the weapon on a failure (by hand). The save is an emanation around you, in place of the
 * parse's one creature in a placed radius.
 */
export default class BellOfResonance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Ring the Bell",
      noTemplate: false,
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature wielding a metal weapon, which drops it on a failed save",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "30", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

}
