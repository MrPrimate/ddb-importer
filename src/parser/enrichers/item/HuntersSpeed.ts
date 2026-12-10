import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Hunter's Speed (Obojima: Tales from the Tall Grass): for 1 minute a flying speed of 90 feet, and
 * when you take the Attack action you can make 1 + a d4 roll additional attacks. Drink rolls the d4;
 * DDB's effect added 90 to any flying speed you already had.
 */
export default class HuntersSpeed extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      activationCondition: "Click Additional Attacks on the card for the extra attacks",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        roll: { formula: "1d4", name: "Additional Attacks (plus 1)", prompt: false, visible: true },
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hunter's Speed",
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("90", 20, "system.attributes.movement.speeds.fly")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "A flying speed of 90 feet. Whenever you take the Attack action, you can make additional attacks equal to 1 + the d4 rolled when you drank the potion.",
        },
      },
    ];
  }

}
