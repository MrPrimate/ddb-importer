import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Guardian Spheres (Obojima: Tales from the Tall Grass): a set of 1d4 + 1 floating spheres, five at
 * the roll's maximum, each with 5 Hit Points it sacrifices to reduce the damage of an attack
 * targeting you; a sphere at 0 drops inert, and the spheres recover at dawn. The item's uses are the
 * spheres: Intercept spends one per sphere sacrificed (consumption scaling) and rolls the reduction.
 */
export default class GuardianSpheres extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Intercept",
      activationType: "special",
      activationCondition: "When an attack targeting you would deal damage: each sphere sacrificed reduces it by 5",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addScalingFormula: "1",
      addConsumptionScalingMax: "@item.uses.value",
      data: {
        roll: { formula: "5 * @scaling", name: "Damage Reduced", prompt: false, visible: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5", [{ period: "dawn", type: "recoverAll" }]);
  }

}
