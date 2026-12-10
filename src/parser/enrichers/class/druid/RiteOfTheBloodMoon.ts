import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class RiteOfTheBloodMoon extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    if (this.isAction) return null;
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData | null {
    if (this.isAction) return null;
    return {
      name: "Activate Blood Moon",
      targetType: "self",
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Wild Shape",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `3 * @classes.${this.classIdentifier("Druid")}.levels`,
          types: ["temphp"],
        }),
        duration: durationPatch({ units: "minute", value: "10" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Blood Moon",
        activityMatch: "Activate Blood Moon",
        options: {
          durationSeconds: 600,
          description: "Speed increases by 10 feet, you can take the Dash action as a Bonus Action, and once per hit you can deal an extra 1d6 Necrotic damage with weapon or Unarmed Strike attacks.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementBonusChange("10", 20),
        ],
      },
    ];
  }

}
