import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, usesPatch } from "../../data/ActivityShapes";

export default class ConsumeDarkness extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "bonus",
      activationCondition: "While raging in Dim Light or Darkness",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "self" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: "1d12 + @abilities.con.mod",
          types: ["healing"],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: usesPatch({
        max: "1",
        recovery: [{ period: "sr", type: "recoverAll", formula: "" }],
      }),
    };
  }

}
