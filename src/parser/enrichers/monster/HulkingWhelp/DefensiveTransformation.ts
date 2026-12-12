import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, selfTarget } from "../../data/ActivityShapes";

/**
 * Defensive Transformation: the whelp itself makes the Wisdom save, transforming into its hulking
 * form on a failure (the Change Shape bonus action, by hand).
 */
export default class DefensiveTransformation extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: selfRange(),
        target: selfTarget(),
      },
    };
  }

}
