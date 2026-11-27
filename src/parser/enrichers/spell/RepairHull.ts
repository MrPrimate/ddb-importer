import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The touched vehicle (with at least 1 Hit Point) regains 4d12 plus the spellcasting modifier, 1d12
 * more per slot level above 3rd. DDB made it damage of an "additional" type.
 */
export default class RepairHull extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      removeDamageParts: true,
      data: {
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "A vehicle with at least 1 Hit Point" }, template: {} },
        healing: DDBEnricherData.basicDamagePart({ number: 4, denomination: 12, bonus: "@mod", type: "healing", scalingMode: "whole", scalingNumber: 1 }),
      },
    };
  }

}
