import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class BolsterUndeadBonusTempHP extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bolster Undead",
      targetType: "ally",
      activationType: "bonus",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@classes.${this.classIdentifier("Wizard")}.levels`,
          types: ["temphp"],
        }),
        range: rangePatch({ units: "ft", value: "60" }),
      },
    };
  }

}
