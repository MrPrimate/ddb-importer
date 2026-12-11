import DDBEnricherData from "../../data/DDBEnricherData";
import { activityActivation, rangePatch, targetPatch } from "../../data/ActivityShapes";

export default class VitalityOfTheTree extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Vitality Surge",
      targetType: "self",
      rangeSelf: true,
      activationType: "special",
      activationCondition: "You enter a rage.",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@classes.${this.classIdentifier("Barbarian")}.levels`,
          types: ["temphp"],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Life-Giving Force",
          type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        },
        build: {
          generateConsumption: true,
          generateTarget: true,
          generateHealing: true,
          generateActivation: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "10" }),
          activationOverride: activityActivation({
            type: "turnStart",
            value: 1,
            condition: "At the start of each of your turns (whilst raging)",
          }),
          targetOverride: targetPatch({
            type: "ally",
            count: "1",
          }),
          healingPart: DDBEnricherData.basicDamagePart({
            customFormula: `(@scale.${this.classIdentifier("Barbarian")}.rage-damage)d6`,
            type: "temphp",
          }),
        },
        overrides: {
          useActivitySnippet: true,
        },
      },
    ];
  }

}
