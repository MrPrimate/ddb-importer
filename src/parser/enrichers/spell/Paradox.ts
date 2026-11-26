import DDBEnricherData from "../data/DDBEnricherData";

/** The damage goes to the one creature whose action is undone. */
export default class Paradox extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "The creature that took the undone action" },
          template: {},
        },
      },
    };
  }

}
