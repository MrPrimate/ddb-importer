import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Borboss' Joyous Wand of Color (The Griffon's Saddlebag: Book One): while holding it you draw
 * illusory, dim-lit strokes in the air or on surfaces, fading after an hour (by hand). Drawing on an
 * object an unwilling creature wears or carries needs it to fail a DC 10 Dexterity save (Draw on a
 * Carried Object, in place of the parse's template).
 */
export default class BorbossJoyousWandOfColor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Draw on a Carried Object",
      activationType: "special",
      activationCondition: "You draw on an object worn or carried by an unwilling creature: it avoids the drawing on a success",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: touchRange(),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

}
