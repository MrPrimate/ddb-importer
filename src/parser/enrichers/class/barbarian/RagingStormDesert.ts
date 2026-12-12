import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class RagingStormDesert extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      targetType: "creature",
      rangeSelf: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `floor(@classes.${this.classIdentifier("Barbarian")}.levels / 2)`,
              types: ["fire"],
            }),
          ],
        }),
        save: activitySave({
          ability: ["dex"],
          calculation: "con",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
          prompt: false,
        }),
      },
    };
  }

}
