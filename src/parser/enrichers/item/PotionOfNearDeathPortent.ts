import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId, itemFeature } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRoll, limitedUses } from "../data/ActivityShapes";

/**
 * Potion of Near-Death Portent (Northlands Worldbook): the next time within 1 hour you would drop to
 * 0 Hit Points, use a Reaction to roll 1d20: 10 or higher and you take no damage, otherwise you drop
 * to 1 Hit Point instead. Drinking is a self-enchantment lasting the hour (see _ActiveConsumable),
 * whose rider is that reaction (Portent); its outcome is applied by hand, and the potion is ended
 * from the renamed drink once the portent is used.
 */
export default class PotionOfNearDeathPortent extends DDBEnricherData {

  static PORTENT = "Portent";

  static EFFECT_ID = "ddbNearDeathPort";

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
      duration: { value: "1", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const portent = itemFeature(PotionOfNearDeathPortent.PORTENT, {
      activationType: "reaction",
      condition: "You would be reduced to 0 Hit Points: on 10 or higher you take no damage, otherwise you drop to 1 Hit Point instead. Then end the potion",
      roll: activityRoll({ formula: "1d20", name: "Portent" }),
    });
    // once per potion: each drink adds a fresh copy of the rider, unspent
    portent.overrides = {
      ...portent.overrides,
      noConsumeTargets: false,
      addActivityConsume: true,
      data: { ...portent.overrides?.data, uses: limitedUses({ max: "1" }) },
    };
    return [portent];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Near-Death Portent",
      endName: "End Near-Death Portent",
      effectId: PotionOfNearDeathPortent.EFFECT_ID,
      description: "The next time within the hour that you would be reduced to 0 Hit Points, you can use your Reaction to roll 1d20 (Portent): on 10 or higher you take no damage, otherwise you are reduced to 1 Hit Point instead.",
      activityRiders: [itemActivityId(PotionOfNearDeathPortent.PORTENT)],
    });
  }

}
