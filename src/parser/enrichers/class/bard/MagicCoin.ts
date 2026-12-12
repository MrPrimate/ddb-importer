import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class MagicCoin extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? DDBEnricherData.ACTIVITY_TYPES.ATTACK : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "action",
      data: {
        attack: attackPatch({ ability: "cha", type: "ranged", classification: "spell" }),
        range: rangePatch({ units: "ft", value: 60 }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "1",
              types: ["bludgeoning"],
            }),
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("College of Mercantile")}.magic-coin`,
              types: ["thunder"],
            }),
          ],
        }),
      },
    };
  }

}
