import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Millstone of Grinding (Where Evil Lives): the parsed action, which any creature can take, adds the
 * magic flour to water and restores the ground object; the parse aimed it at a creature.
 */
export default class MillstoneOfGrinding extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Restore the Flour",
      activationType: "action",
      activationCondition: "Add a pinch of the millstone's magic flour to water: it returns to the Small or Tiny object it was ground from",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

}
