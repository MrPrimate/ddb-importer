import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, spellSlotTarget } from "../../data/ActivityShapes";

export default class NatureMagician extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Nature Magician",
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      addScalingMode: "formula",
      addActivityConsume: true,
      additionalConsumptionTargets: [
        spellSlotTarget("2", "-1", { scalingMode: "level", scalingFormula: "2" }),
      ],
      data: {
        uses: foundry.utils.mergeObject({ override: true }, this.data.system.uses),
        consumption: consumptionPatch({
          scaling: `@scale.${this.classIdentifier("Druid")}.wild-shape-uses`,
          spellSlot: true,
        }),
      },
    };
  }

}
