import DDBEnricherData from "../../data/DDBEnricherData";
import { activityRoll, consumptionPatch } from "../../data/ActivityShapes";

/** Couatl Herald Benevolent Presence: spend Mercy Dice and add them to an Insight, Performance or Persuasion check. */
export default class AgentOfMercyBenevolentPresence extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      activationType: "special",
      activationCondition: "You make a Wisdom (Insight) or Charisma (Performance or Persuasion) check",
      addItemConsume: true,
      itemConsumeTargetName: "agent-of-mercy",
      addScalingMode: "amount",
      addScalingFormula: "1",
      data: {
        consumption: consumptionPatch({ scaling: "@item.uses.value" }),
        roll: activityRoll({ formula: `(@scaling)d@scale.${this.subclassIdentifier("Couatl Herald")}.agent-of-mercy.faces`, name: "Check Bonus" }),
      },
    };
  }

}
