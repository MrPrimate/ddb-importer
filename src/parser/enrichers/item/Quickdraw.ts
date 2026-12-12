import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemUses, offMidiHitPath } from "./_ItemActivities";
import { activityActivation, damagePatch, instantDuration, reactionActivation } from "../data/ActivityShapes";

/**
 * Quickdraw (The Griffon's Saddlebag: Book One): a wrist-worn hand crossbow fired by two rings, holding
 * one shot (an item use). While the rings are set and it is loaded, its attack is a Bonus Action, or a
 * Reaction at the start of your first turn of a combat (Quick Shot), each spending the shot. Reloading
 * and resetting the rings takes 1 minute (Reload and Reset the Rings).
 */
export default class Quickdraw extends DDBEnricherData {

  static CONDITION = "The rings are set and the crossbow is loaded";

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      activationType: "bonus",
      activationCondition: Quickdraw.CONDITION,
      overrideActivation: true,
      addItemConsume: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Quick Shot", type: DDBEnricherData.ACTIVITY_TYPES.ATTACK },
        build: {
          generateAttack: true,
          generateDamage: true,
          generateActivation: true,
          generateConsumption: false,
          // the crossbow's own range, normal and long
          generateRange: false,
          includeBaseDamage: true,
          activationOverride: reactionActivation(`At the start of your first turn of a combat. ${Quickdraw.CONDITION}`),
          noeffect: true,
        },
        overrides: {
          addItemConsume: true,
          itemConsumeValue: "1",
          noeffect: true,
          data: { damage: damagePatch({ includeBase: true, parts: [] }) },
        },
      },
      offMidiHitPath(itemActivity("Reload and Reset the Rings", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        addItemConsume: true,
        itemConsumeValue: "-@item.uses.spent",
        data: { duration: instantDuration() },
      }, {
        activationOverride: activityActivation({ type: "minute", value: 1 }),
      })),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
