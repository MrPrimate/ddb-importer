import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, specialRange } from "../data/ActivityShapes";

/**
 * Blasting Powder (Explorer's Guide to Wildemount): an ignited pouch explodes, each creature within
 * 5 feet making a DC 13 Dexterity save for 3d6 bludgeoning damage, half on a success. Pouches bound
 * together explode at once, each extra pouch adding 1d6 (to 10d6) and 5 feet of radius (to 20
 * feet, 8 pouches): consumption scaling spends one more pouch from the stack per step, and the damage and the
 * sphere's size read the step.
 */
export default class BlastingPowder extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "Ignited by an open flame or a fuse; bind more pouches together for a bigger blast",
      addItemConsume: true,
      addScalingMode: "amount",
      addScalingFormula: "1",
      // the usage dialog reads the maximum as the scaling value, the first pouch included
      addConsumptionScalingMax: "8",
      data: {
        range: specialRange("Where the pouch explodes"),
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          // a placed area: a radius template would follow the user's token
          template: { count: "1", contiguous: false, type: "sphere", size: "min(5 * @scaling, 20)", width: "", height: "", units: "ft" },
        },
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 6, type: "bludgeoning", scalingMode: "whole", scalingNumber: 1 }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true, trackingEffect: false };
  }

}
