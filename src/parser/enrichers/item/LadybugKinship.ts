import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ladybug Kinship (Obojima: Tales from the Tall Grass): opened, it evaporates over 1 minute, releasing
 * 500 ladybugs a round. Opening it is the whole use, so it takes no target (the parse targeted a
 * touched creature).
 */
export default class LadybugKinship extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Open",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
