import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Illuminator's Tattoo (Tasha's Cauldron of Everything): once per dawn, as an action, a touched page
 * of writing becomes invisible to all but you and a named creature for 24 hours, as the official copy
 * (one object, touch).
 */
export default class IlluminatorsTattoo extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Magical Scribing",
      activationType: "action",
      activationCondition: "Speak a creature's name: the writing is visible only to you and that creature; either can end it by touching the script",
      targetType: "object",
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "hour", value: "24" }),
      },
    };
  }

}
