import DDBEnricherData from "../../data/DDBEnricherData";
import { descriptionPatch, durationPatch, rangePatch } from "../../data/ActivityShapes";

export default class GrantTemporaryHitPoints extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "bonus",
      data: {
        description: descriptionPatch({
          chatFlavor: "While the target has these Temporary Hit Points, it can lose all of them when it hits with a weapon or Unarmed Strike to deal that many extra Radiant damage.",
        }),
        range: rangePatch({ units: "ft", value: 30 }),
        duration: durationPatch({ units: "minute", value: "10" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `floor(@classes.${this.classIdentifier("Bard")}.levels / 2) + @abilities.cha.mod`,
          types: ["temphp"],
        }),
      },
    };
  }

}
