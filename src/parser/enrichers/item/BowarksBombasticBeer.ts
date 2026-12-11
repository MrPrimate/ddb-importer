import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Bowark's Bombastic Beer (Obojima: Tales from the Tall Grass): until the potion wears off you can
 * reroll any ability check, attack roll or saving throw you make, seven times in all. Drinking is a
 * self-enchantment (see _ActiveConsumable) whose rider, Reroll, has seven uses of its own, fresh with
 * each drink; the potion ends when they are spent.
 */
export default class BowarksBombasticBeer extends DDBEnricherData {

  static REROLL = "Reroll";

  static EFFECT_ID = utils.namedIDStub("Bowarks Bombastic Beer", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "bonus",
      duration: { value: "", units: "spec" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(BowarksBombasticBeer.REROLL, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "After you make an ability check, attack roll or saving throw: reroll it. The potion wears off after the seventh reroll",
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "7" }),
          duration: instantDuration(),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Bowark's Bombastic Beer",
      endName: "End Beer",
      effectId: BowarksBombasticBeer.EFFECT_ID,
      description: "You can reroll an ability check, attack roll or saving throw you make, seven times in all; the potion wears off after the seventh.",
      activityRiders: [itemActivityId(BowarksBombasticBeer.REROLL)],
    });
  }

}
