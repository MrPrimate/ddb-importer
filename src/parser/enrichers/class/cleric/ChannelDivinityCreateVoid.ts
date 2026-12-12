import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ChannelDivinityCreateVoid extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `1d8 + @classes.${this.classIdentifier("Cleric")}.levels`,
              type: "force",
            }),
          ],
        }),
        range: rangePatch({ units: "ft", value: "60" }),
        target: targetPatch({
          template: templatePatch({ type: "radius", size: "15", units: "ft" }),
        }),
      },
    };
  }

}
