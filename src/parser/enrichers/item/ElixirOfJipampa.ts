import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Elixir of Jipampa (Obojima: Tales from the Tall Grass): for 24 hours a +5 bonus to Initiative
 * rolls, and when a trigger would allow a Reaction you have already used this round you can take a
 * second one, which ends the potion. Drinking is a self-enchantment (see _ActiveConsumable): the
 * rider effect carries the Initiative bonus and the rider Second Reaction marks the extra Reaction.
 * Both end with the Drink's 24-hour enchantment.
 */
export default class ElixirOfJipampa extends DDBEnricherData {

  static REACTION = "Second Reaction";

  static EFFECT_ID = utils.namedIDStub("Elixir of Jipampa", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "24", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(ElixirOfJipampa.REACTION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "When a trigger allows a Reaction you have already used this round: take a second Reaction, then the potion ends (use End Jipampa)",
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "1" }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Elixir of Jipampa",
      endName: "End Jipampa",
      effectId: ElixirOfJipampa.EFFECT_ID,
      description: "For 24 hours, +5 to Initiative rolls. When a trigger would allow you a Reaction you have already used this round, you can take a second Reaction, which ends the potion.",
      activityRiders: [itemActivityId(ElixirOfJipampa.REACTION)],
      riderEffect: {
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("5", 20, "system.attributes.init.roll.bonus")],
      },
    });
  }

}
