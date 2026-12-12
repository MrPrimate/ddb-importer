import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch, targetPatch } from "../../data/ActivityShapes";

export default class SpikedRetribution extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      activationType: "bonus",
      rangeSelf: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "3",
              types: ["piercing"],
            }),
          ],
        }),
        range: rangePatch({ units: "ft", value: 5 }),
        target: targetPatch({
          type: "enemy",
        }),
      },
    };
  }

}
