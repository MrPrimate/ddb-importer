import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Star of Iron (Flee, Mortals!): a reach maul (DDB's properties) whose hit hexes the creature until
 * the end of its next turn, subtracting a d4 from its attack rolls and saving throws (dnd5e's own
 * roll bonus rules on the target). The parse read that turn onto the attack, which is instant. An
 * action changes the head's look.
 */
export default class StarOfIron extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Change Appearance", {
        activationType: "action",
        condition: "While holding the maul, choose its head's shape and color",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Star of Iron: Hexed",
        activityTypesMatch: ["attack"],
        options: {
          transfer: false,
          expiry: "targetEnd",
          description: "Subtract a d4 from attack rolls and saving throws until the end of your next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "-1d4"),
          DDBEnricherData.ChangeHelper.ruleBonusChange("save", "-1d4"),
        ],
      },
    ];
  }

}
