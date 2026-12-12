import DDBEnricherData from "../data/DDBEnricherData";
import { consumptionPatch, damagePatch, selfRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Demonglass Orb (Frontiers of Eberron: Quickstone): when you cast a Divination spell through it,
 * you can take 1 to 4 d6 Necrotic damage (which can't be reduced) to lower one affected creature's
 * save by 1 per die, chosen before the result is known. Life Force is that self damage, the dice
 * picked as the scaling.
 */
export default class DemonglassOrb extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Give Up Life Force",
      activationType: "special",
      activationCondition: "You cast a Divination spell using the Orb as a focus: one creature affected by the spell subtracts 1 from its save per die, decided before the DM reveals the result. This damage can't be reduced",
      overrideActivation: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
          override: true,
        }),
        damage: damagePatch({
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["necrotic"], scalingMode: "whole", scalingNumber: 1 })],
        }),
        consumption: consumptionPatch({ targets: [], scaling: "4" }),
      } as Partial<I5eActivity>,
    };
  }

}
