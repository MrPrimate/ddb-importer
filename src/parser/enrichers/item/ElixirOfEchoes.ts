import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Elixir of Echoes (Obojima: Tales from the Tall Grass): once within the next minute you can cast a
 * spell another creature cast within 100 feet of you in the last minute, with no slot or material
 * components and that creature's DC and attack bonus. Drinking is a self-enchantment (see
 * _ActiveConsumable) whose one-use rider Copied Cast marks the cast; the spell itself is by hand.
 */
export default class ElixirOfEchoes extends DDBEnricherData {

  static CAST = "Copied Cast";

  static EFFECT_ID = utils.namedIDStub("Elixir of Echoes", { prefix: "eff" });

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
      duration: { value: "1", units: "minute" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(ElixirOfEchoes.CAST, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "Cast a spell another creature cast within 100 feet of you in the last minute, with no slot or material components, using its DC and attack bonus (by hand); the potion then ends (use End Echoes)",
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
      name: "Elixir of Echoes",
      endName: "End Echoes",
      effectId: ElixirOfEchoes.EFFECT_ID,
      description: "Once within the next minute, you can cast a spell another creature cast within 100 feet of you in the last minute (you must have been aware of it), without expending a spell slot or material components, using that creature's spell save DC and attack bonus.",
      activityRiders: [itemActivityId(ElixirOfEchoes.CAST)],
    });
  }

}
