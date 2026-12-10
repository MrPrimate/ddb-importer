import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * The range grows by 30 feet per slot level above 3rd. The target's size limit (Large, then Huge
 * at 6th and Gargantuan at 9th) and the swap itself are left to the table.
 */
export default class Switcheroo extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: rangePatch({ units: "ft", value: "90 + 30 * (@item.level - 3)", override: true }),
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "A Large or smaller creature (Huge at 6th level, Gargantuan at 9th)" },
          template: {},
        },
      },
    };
  }

}
