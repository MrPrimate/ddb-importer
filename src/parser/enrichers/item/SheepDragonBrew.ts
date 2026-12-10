import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Sheep Dragon Brew (Obojima: Tales from the Tall Grass): for 1 hour a coat of sheep dragon wool gives
 * +1 AC and Resistance to Cold damage.
 */
export default class SheepDragonBrew extends DDBEnricherData {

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
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Sheep Dragon Brew",
        changes: [
          helper.unsignedAddChange("+1", 20, "system.attributes.ac.bonus"),
          helper.damageResistanceChange("cold"),
        ],
        options: { transfer: false, durationSeconds: 3600, description: "A thick coat of sheep dragon wool: +1 AC and Resistance to Cold damage." },
      },
    ];
  }

}
