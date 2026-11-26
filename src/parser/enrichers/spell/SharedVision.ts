import DDBEnricherData from "../data/DDBEnricherData";

/** One willing familiar creature, plus one more per slot level above 2nd. */
export default class SharedVision extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: {
          override: true,
          affects: { count: "@item.level - 1", type: "creature", choice: true, special: "Willing creatures familiar to you (one more per slot level above 2nd)" },
          template: {},
        },
      },
    };
  }

}
