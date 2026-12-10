import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class BloodBoon extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "reaction",
      activationCondition: "A creature you can see within 60 feet is reduced to 0 hit points",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: "60" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@classes.${this.classIdentifier("Druid")}.levels`,
          types: ["temphp"],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<p><i>When you use this feature, remember to also regain 1 spent Hit Die.</i></p>`,
    };
  }

}
