import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave } from "../../data/ActivityShapes";

export default class CrushingSteps extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "enemy",
      activationType: "special",
      activationCondition: "You move through the space of a smaller enemy",
      data: {
        save: activitySave({
          ability: ["str"],
          calculation: "str",
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Crushed Underfoot",
        statuses: ["Prone"],
        options: {
          description: "Prone and can't take Reactions until the start of its next turn.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.midiNoReactionsChange(),
        ],
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eNoReactionsChange(),
        ],
      },
    ];
  }

}
