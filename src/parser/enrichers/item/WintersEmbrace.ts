import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Winter's Embrace (The Griffon's Saddlebag: Book One): a Breastplate with DDB's Resistance to Cold and
 * Fire damage, whose wearer ignores the extra cost of Difficult Terrain made of ice or snow. Once per dawn
 * (DDB's cast on its own use) it casts ice storm as a level 6 spell at save DC 16, centered on a point
 * within 5 feet of you, and you are immune to its effects.
 */
export default class WintersEmbrace extends DDBEnricherData {

  static CONDITION = "The storm is centered on a point within 5 feet of you, and you are immune to its effects";

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Ice Storm": {
        level: 6,
        dc: 16,
        range: { value: "5", units: "ft" },
        activation: actionActivation(WintersEmbrace.CONDITION),
      },
    });
  }
}
