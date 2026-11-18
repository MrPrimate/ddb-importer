import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spare the Dying: the creature at 0 hit points becomes Stable. Humblewood Tales' Field Medic lets
 * its granted copy be cast as a bonus action.
 */
export default class SpareTheDying extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    if (this.ddbParser.lookupName !== "Field Medic") return null;
    return {
      activationType: "bonus",
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Stabilized",
        statuses: ["Stable"],
        options: {
          durationSeconds: null,
        },
      },
    ];
  }

}
