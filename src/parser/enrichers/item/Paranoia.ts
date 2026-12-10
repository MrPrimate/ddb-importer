import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Paranoia (Obojima: Tales from the Tall Grass): for 8 hours you can't be surprised. Drinking applies
 * an 8-hour effect on the drinker with immunity to dnd5e's Surprised status; surprise a table rules
 * without that status is by hand.
 */
export default class Paranoia extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: activityDuration({ units: "hour", value: "8" }),
      } as Partial<I5eActivity>,
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Paranoia",
        changes: [DDBEnricherData.ChangeHelper.conditionImmunityChange("surprised")],
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "Heightened senses and the sneaking suspicion that you are being stalked: for 8 hours you can't be surprised.",
        },
      },
    ];
  }

}
