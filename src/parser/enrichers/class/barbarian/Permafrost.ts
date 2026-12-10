import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class Permafrost extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Extend Rage",
      useActivitySnippet: true,
      targetType: "self",
      activationType: "special",
      activationCondition: "Your Rage would end while you don't have the Unconscious condition",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "self" }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: {
        max: "max(1, @abilities.con.mod)",
        recovery: [{ period: "lr", type: "recoverAll", formula: "" }],
      },
    };
  }

}
