import DDBEnricherData from "../../data/DDBEnricherData";
import { descriptionPatch } from "../../data/ActivityShapes";

export default class InspirationalDance extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? DDBEnricherData.ACTIVITY_TYPES.HEAL : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "bonus",
      addItemConsume: true,
      itemConsumeTargetName: "Bardic Inspiration",
      data: {
        description: descriptionPatch({
          chatFlavor: "The target can immediately take a Reaction to move up to its Speed without provoking Opportunity Attacks, or take the Dodge action.",
        }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `max(2, @scale.${this.classIdentifier("Bard")}.inspiration + @abilities.cha.mod)`,
          types: ["temphp"],
        }),
      },
    };
  }

}
