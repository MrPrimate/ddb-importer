import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, damagePatch } from "../../data/ActivityShapes";

export default class WitchHuntersStrike extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      name: "Strike",
      activationType: "special",
      activationCondition: "When you hit a creature with a weapon attack or Unarmed Strike",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `(1 + min(floor(@classes.${this.classIdentifier("Cleric")}.levels / 14), 1))d8`,
              type: "force",
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: {
          name: "Strike (Concentrating Target)",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateConsumption: true,
          generateActivation: true,
          generateDamage: true,
          generateTarget: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "When you hit a creature concentrating on a spell",
          }),
          damageParts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `(2 + min(floor(@classes.${this.classIdentifier("Cleric")}.levels / 14), 1))d8`,
              type: "force",
            }),
          ],
        },
      },
    ];
  }

}
