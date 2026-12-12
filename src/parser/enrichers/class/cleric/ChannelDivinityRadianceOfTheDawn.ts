import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ChannelDivinityRadianceOfTheDawn extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "enemy",
      data: {
        save: activitySave({ ability: ["con"], calculation: "spellcasting" }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `2d10 + @classes.${this.classIdentifier("Cleric")}.levels`,
              type: "radiant",
            }),
          ],
        }),
        target: targetPatch({
          template: templatePatch({ type: "radius", size: "30", units: "ft" }),
        }),
      },
    };
  }
}
