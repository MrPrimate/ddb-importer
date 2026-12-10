import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Willowshade Oil (Explorer's Guide to Wildemount): an action to apply it to a creature petrified for
 * less than 1 minute ends the condition at the start of that creature's next turn. The minute is a
 * condition of use, not how long the oil lasts.
 */
export default class WillowshadeOil extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Apply Oil",
      activationCondition: "A creature that has been petrified for less than 1 minute; the condition ends at the start of its next turn",
      data: {
        duration: instantDuration(),
      },
    };
  }

}
