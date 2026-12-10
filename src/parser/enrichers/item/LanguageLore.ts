import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Language Lore (Obojima: Tales from the Tall Grass): for 1 hour you understand the literal meaning of
 * any spoken language you hear. All languages, as Comprehend Languages has them (DDB's effect wrote
 * "All" as a custom language).
 */
export default class LanguageLore extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Language Lore",
        changes: [
          DDBEnricherData.ChangeHelper.addChange("ALL", 20, "system.traits.languages.value"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: "You understand the literal meaning of any spoken language that you hear." },
      },
    ];
  }

}
