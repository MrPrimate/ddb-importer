import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Face of Fugari (Obojima: Tales from the Tall Grass): for the next minute you have Advantage on
 * Charisma (Intimidation) checks. The parse had no effect.
 */
export default class FaceOfFugari extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Face of Fugari",
        changes: [DDBEnricherData.ChangeHelper.advantageSkillChange("itm")],
        options: { transfer: false, durationSeconds: 60, description: "Advantage on Charisma (Intimidation) checks." },
      },
    ];
  }

}
