import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Iron Belly (Obojima: Tales from the Tall Grass): 5 Temporary Hit Points and Resistance to Poison
 * damage for 1 hour. The parse had a bare utility.
 */
export default class IronBelly extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({ bonus: "5", types: ["temphp"] }),
        duration: activityDuration({ units: "hour", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Iron Belly",
        changes: [DDBEnricherData.ChangeHelper.damageResistanceChange("poison")],
        options: { transfer: false, durationSeconds: 3600, description: "Resistance to Poison damage." },
      },
    ];
  }

}
