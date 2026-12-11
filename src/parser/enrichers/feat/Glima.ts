import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave } from "../data/ActivityShapes";

/** Northlands Glima: an unarmed hit on a creature up to one size larger forces a Strength save (Strength DC) or it has the Prone condition. */
export default class Glima extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
      name: "Glima",
      activationType: "special",
      activationCondition: "You hit a creature within 5 feet that is no more than one size larger than you with an unarmed attack",
      targetType: "creature",
      data: {
        save: activitySave({ ability: ["str"], calculation: "str" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Glima: Prone",
        activityMatch: "Glima",
        statuses: ["Prone"],
      },
    ];
  }

}
