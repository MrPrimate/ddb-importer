import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Scroll of the Comet (Icewind Dale: Rime of the Frostmaiden): read outdoors as an action, it drops
 * a comet on a point up to 1 mile away, a 500-foot-radius crater where each creature makes a DC 20
 * Dexterity save, taking 30d10 force damage or half on a success. The parser left the save with no
 * damage or area.
 */
export default class ScrollOfTheComet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Read Scroll",
      activationType: "action",
      activationCondition: "Outdoors only: read indoors, nothing happens and the scroll is wasted",
      overrideTarget: true,
      data: {
        damage: {
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 30, denomination: 10, type: "force" })],
        },
        range: activityRange({ units: "mi", value: "1" }),
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "" },
          template: { count: "1", contiguous: false, type: "sphere", size: "500", width: "", height: "", units: "ft" },
          prompt: true,
        },
        duration: instantDuration(),
      },
    };
  }

}
