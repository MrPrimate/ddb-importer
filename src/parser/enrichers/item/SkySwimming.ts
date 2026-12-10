import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Sky Swimming (Obojima: Tales from the Tall Grass): for 10 minutes a Fly Speed of 15 feet with hover,
 * under the rules for underwater combat (DDB's effect added 15 to any Fly Speed you had and could not
 * hover).
 */
export default class SkySwimming extends DDBEnricherData {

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
        name: "Sky Swimming",
        changes: [
          helper.upgradeChange("15", 20, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
        options: { transfer: false, durationSeconds: 600, description: "A Fly Speed of 15 feet and you can hover, swimming through the sky; while flying this way you follow the rules for underwater combat." },
      },
    ];
  }

}
