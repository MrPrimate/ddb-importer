import DDBEnricherData from "../../data/DDBEnricherData";
import { rollPatch } from "../../data/ActivityShapes";

export default class ChargeMagicItem extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noConsumeTargets: true,
      addSpellSlotConsume: true,
      addSpellSlotScalingMode: "level",
      addSpellSlotScalingFormula: "1",
      spellSlotConsumeTarget: "1",
      addConsumptionScalingMax: "",
      data: {
        roll: rollPatch({ formula: `(@scaling)`, name: "Charges Gained" }),
      },
    };
  }
}
