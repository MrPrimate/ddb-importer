import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Soft Paw (Obojima: Tales from the Tall Grass): for 10 minutes Advantage on Dexterity checks.
 */
export default class SoftPaw extends DDBEnricherData {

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
        duration: activityDuration({ units: "minute", value: "10" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Soft Paw",
        changes: [
          helper.abilityCheckRollModeChange("dex", helper.ADVANTAGE),
        ],
        options: { transfer: false, durationSeconds: 600, description: "Fur-covered paws: Advantage on Dexterity checks." },
      },
    ];
  }

}
