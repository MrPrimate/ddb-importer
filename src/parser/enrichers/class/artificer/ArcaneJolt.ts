import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class ArcaneJolt extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction
      ? DDBEnricherData.ACTIVITY_TYPES.DAMAGE
      : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      name: "Destructive Energy",
      activationType: "special",
      activationCondition: "When you or your Steel Defender hit with an attack",
      targetType: "creature",
      addItemConsume: true,
      // "within 30 feet of the target" is where the heal may land, not an area
      noTemplate: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `(2 + 2 * min(floor(@classes.${this.classIdentifier("Artificer")}.levels / 15), 1))d6`,
              types: ["force"],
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
          name: "Restorative Energy",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateActivation: true,
          generateConsumption: true,
          generateHealing: true,
          generateRange: true,
          generateTarget: true,
        },
        overrides: {
          activationType: "special",
          activationCondition: "When you or your Steel Defender hit with an attack",
          targetType: "creature",
          addItemConsume: true,
          noTemplate: true,
          data: {
            range: rangePatch({ units: "ft", value: 30 }),
            healing: DDBEnricherData.basicDamagePart({
              customFormula: `(2 + 2 * min(floor(@classes.${this.classIdentifier("Artificer")}.levels / 15), 1))d6`,
              types: ["healing"],
            }),
          },
        },
      },
    ];
  }

}
