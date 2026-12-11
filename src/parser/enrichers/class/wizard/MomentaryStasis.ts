import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave } from "../../data/ActivityShapes";

export default class MomentaryStasis extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  // Large or smaller only, which the target filter cannot express; the condition carries it
  override get activity(): IDDBActivityData {
    return {
      name: "Momentary Stasis",
      activationType: "action",
      activationCondition: "Target must be Large or smaller",
      targetType: "creature",
      targetCount: 1,
      rangeType: "ft",
      rangeValue: 60,
      addItemConsume: true,
      data: {
        save: activitySave({
          ability: ["con"],
          calculation: "spellcasting",
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Momentary Stasis",
        options: {
          expiry: "sourceEnd",
          description: "Incapacitated with a speed of 0 until the end of the wizard's next turn. Ends early if the creature takes damage.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 90),
        ],
        statuses: ["Incapacitated"],
        daeSpecialDurations: ["isDamaged"],
      },
    ];
  }

}
