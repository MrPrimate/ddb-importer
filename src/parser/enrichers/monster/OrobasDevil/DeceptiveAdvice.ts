import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, selfTarget, specialActivation } from "../../data/ActivityShapes";

/**
 * Deceptive Advice: casting a divination spell gives the orobas Advantage on Charisma (Deception)
 * checks for 1 minute, a special activation applying that to itself.
 */
export default class DeceptiveAdvice extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        activation: specialActivation("The orobas casts a spell of the divination school"),
        range: selfRange(),
        target: selfTarget(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Deceptive Advice",
        options: { durationSeconds: 60 },
        changes: [DDBEnricherData.ChangeHelper.advantageSkillChange("dec")],
      },
    ];
  }

}
