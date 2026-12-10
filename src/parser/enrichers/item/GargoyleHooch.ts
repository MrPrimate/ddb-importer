import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Gargoyle Hooch (Obojima: Tales from the Tall Grass): for the next hour your skin is living stone:
 * +2 AC and your walking speed is reduced by 5 feet (DDB's effect had the AC only).
 */
export default class GargoyleHooch extends DDBEnricherData {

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
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Gargoyle Hooch",
        changes: [
          helper.unsignedAddChange("+2", 20, "system.attributes.ac.bonus"),
          helper.addChange("-5", 20, "system.attributes.movement.speeds.walk"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: "Your skin is living stone: +2 AC, and your walking speed is reduced by 5 feet." },
      },
    ];
  }

}
