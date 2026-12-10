import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Musical Mixer (Obojima: Tales from the Tall Grass): uncorked, it plays ethereal music for 1 hour as it
 * evaporates. Uncorking it is the whole use, so it takes no target (the parse targeted a touched
 * creature).
 */
export default class MusicalMixer extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Uncork",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

}
