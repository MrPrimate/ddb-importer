import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, usesPatch } from "../../data/ActivityShapes";

export default class Blindside extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? DDBEnricherData.ACTIVITY_TYPES.DAMAGE : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    if (!this.isAction) return {};
    return {
      targetType: "creature",
      activationType: "special",
      activationCondition: "You hit a creature that has not yet taken a turn, that you misdirected this turn, or with an attack roll made with Advantage",
      addItemConsume: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `(5 + 2 * min(floor(@classes.${this.classIdentifier("Fighter")}.levels / 15), 1) + 2 * min(floor(@classes.${this.classIdentifier("Fighter")}.levels / 18), 1))d6`,
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    if (this.isAction) return {};
    return {
      uses: usesPatch({
        max: "1",
        recovery: [{ period: "sr", type: "recoverAll", formula: "" }],
      }),
    };
  }

}
