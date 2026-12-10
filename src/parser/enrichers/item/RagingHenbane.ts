import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Raging Henbane (Heliana's Guide to Monster Hunting: Part 2): eating the mushroom (an action, its
 * one use) gives Resistance to nonmagical bludgeoning, piercing and slashing damage for 1 minute, and
 * at the start of each of your turns you must use your reaction to attack a random creature in reach
 * (described). DDB granted the Resistance as a passive effect of carrying the mushroom. The effect
 * carries plain Resistance: an actor-wide magical bypass would strip the bearer's other physical
 * Resistances too.
 */
export default class RagingHenbane extends DDBEnricherData {

  static EAT = "Eat";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: RagingHenbane.EAT,
      activationType: "action",
      activationCondition: "Within an hour of the mushroom being picked",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Raging Henbane: Rage",
      activityMatch: RagingHenbane.EAT,
      options: {
        transfer: false,
        description: "Resistance to bludgeoning, piercing and slashing damage from nonmagical attacks. At the start of each of your turns, if a creature is within the reach or range of the weapon you hold, you must use your reaction to make one weapon attack against a random creature within it.",
      },
      changes: ["bludgeoning", "piercing", "slashing"].map((type) => helper.damageResistanceChange(type)),
    }];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
