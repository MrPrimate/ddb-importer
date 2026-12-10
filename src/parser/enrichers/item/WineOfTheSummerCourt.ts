import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Wine of the Summer Court (Book of Ebon Tides): Advantage on Charisma checks for 1 hour (DDB's
 * effect), and one reroll of a failed ability check, attack roll or saving throw in that time. The
 * parse left the hour without its value.
 */
export default class WineOfTheSummerCourt extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "Once in the hour, you can reroll one failed ability check, attack roll, or saving throw",
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      },
    };
  }

}
