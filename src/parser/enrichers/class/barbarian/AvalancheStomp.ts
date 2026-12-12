import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class AvalancheStomp extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "action",
      rangeSelf: true,
      data: {
        save: activitySave({
          ability: ["dex"],
          calculation: "str",
        }),
        target: targetPatch({
          type: "creature",
          choice: true,
          template: templatePatch({ contiguous: false, type: "radius", size: "15", units: "ft" }),
        }),
        damage: damagePatch({
          onSave: "none",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "3d6 + @abilities.str.mod",
              types: ["bludgeoning"],
            }),
          ],
        }),
      },
    };
  }

}
