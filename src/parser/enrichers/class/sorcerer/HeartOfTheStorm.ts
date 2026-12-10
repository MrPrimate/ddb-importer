import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class HeartOfTheStorm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Damage",
      noeffect: true,
      targetType: "enemy",
      activationType: "special",
      data: {
        range: rangePatch({ units: "ft", value: "10" }),
        damage: {
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@classes.${this.classIdentifier("Sorcerer")}.levels`,
              types: ["lightning", "thunder"],
            }),
          ],
        },
      },
    };
  }
}
