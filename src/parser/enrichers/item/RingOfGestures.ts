import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses, setItemSpellListAtWill } from "./_ItemActivities";
import { actionActivation, activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ring of Gestures (The Griffon's Saddlebag: Book One): casts minor illusion at will (DDB's cast), only to
 * alter the appearance of the hand wearing the ring, so the cast is set to yourself with that limit.
 * The gem mimicking the hand's gestures
 * is description only.
 */
export default class RingOfGestures extends DDBEnricherData {

  static CONDITION = "Only to alter the appearance of the hand wearing the ring, such as its size or color";

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Minor Illusion": {
        activation: actionActivation(RingOfGestures.CONDITION),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          prompt: false,
        }),
      },
    });
    setItemCastUses(this.data, { unlimited: ["Minor Illusion"] });
    setItemSpellListAtWill(this, ["Minor Illusion"]);
  }
}
