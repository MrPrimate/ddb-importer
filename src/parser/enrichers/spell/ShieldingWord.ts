import DDBEnricherData from "../data/DDBEnricherData";

/**
 * DDB's heal is right (15 temporary hit points, 5 more per slot level above 2nd, the other choice
 * of higher slots being 30 feet more range) but has no target: one creature.
 */
export default class ShieldingWord extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "" }, template: {} },
      },
    };
  }

}
