import DDBEnricherData from "../data/DDBEnricherData";
import { activityTarget, activityTemplate, damagePatch, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Dust of Corrosion (The Wild Beyond the Witchlight): one throw fills a 10-foot cube from you;
 * nonmagical ferrous metal in it turns to dust, and creatures made wholly or partly of ferrous metal
 * take 4d8 necrotic (DC 13 Constitution, half on a save). The parse had no area, a turn's duration
 * and nothing on a save.
 */
export default class DustOfCorrosion extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw Dust",
      activationCondition: "Only creatures made wholly or partly of ferrous metal save; nonmagical ferrous objects in the area turn to dust",
      data: {
        range: selfRange(),
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ type: "cube", size: "10" }),
        }),
        duration: instantDuration(),
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

}
