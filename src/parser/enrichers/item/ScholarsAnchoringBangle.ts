import DDBEnricherData from "../data/DDBEnricherData";
import { limitedUses } from "../data/ActivityShapes";

export default class ScholarsAnchoringBangle extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Single-Minded Focus",
      targetType: "self",
      activationType: "reaction",
      activationCondition: "When you fail a save to maintain Concentration",
      addItemConsume: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Deep Knowledge",
        options: {
          transfer: true,
          description: "Treat a d20 roll of 9 or lower as a 10 on Study checks with a proficient skill (applied to every Intelligence check).",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleChange({
            category: "check",
            type: "dnd5e.minimum",
            value: "10",
            conditions: { k: "roll.ability", o: "exact", v: "int" },
          }),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        period: "dawn",
      }),
    };
  }

}
