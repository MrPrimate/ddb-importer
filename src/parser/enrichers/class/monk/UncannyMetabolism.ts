import DDBEnricherData from "../../data/DDBEnricherData";
import { itemUsesTarget } from "../../data/ActivityShapes";

export default class UncannyMetabolism extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      rangeSelf: true,
      addItemConsume: true,
      itemConsumeValue: `-@scale.${this.classIdentifier("Monk")}.focus`,
      additionalConsumptionTargets: [
        itemUsesTarget(),
      ],
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@scale.${this.classIdentifier("Monk")}.uncanny-metabolism.die + @classes.${this.classIdentifier("Monk")}.levels`,
          type: "healing",
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      retainChildUses: true,
    };
  }

}
