import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Doomsday Cookie (The Griffon's Saddlebag: Book One): breaking it open rolls a d20 on its death
 * prediction table (the roll on DDB's utility). The Revivify scroll it can become is by hand.
 */
export default class DoomsdayCookie extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Open the Cookie",
      targetType: "self",
      data: {
        roll: { prompt: false, visible: true, formula: "1d20", name: "Prediction" },
        duration: instantDuration(),
      },
    };
  }

}
