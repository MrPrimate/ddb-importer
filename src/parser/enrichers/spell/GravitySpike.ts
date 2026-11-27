import DDBEnricherData from "../data/DDBEnricherData";

/** A creature on the ground takes half the damage on a successful Dexterity save (DDB gave none) and is knocked Prone only on a failure. */
export default class GravitySpike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: { onSave: "half" },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "A creature on the ground" }, template: {} },
      },
    };
  }

}
