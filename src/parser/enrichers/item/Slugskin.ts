import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Slugskin (Obojima: Tales from the Tall Grass): for 1 minute Resistance to Piercing damage; the slime
 * trail is flavour.
 */
export default class Slugskin extends DDBEnricherData {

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
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Slugskin",
        changes: [
          helper.damageResistanceChange("piercing"),
        ],
        options: { transfer: false, durationSeconds: 60, description: "Thick, slippery, rubbery skin: Resistance to Piercing damage. You can exude a slime trail as you move." },
      },
    ];
  }

}
