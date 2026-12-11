import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Essence of Great Rivers (Obojima: Tales from the Tall Grass): for the next 24 hours, when you fail
 * a saving throw you can choose to succeed instead, three times before the potion fades. Drinking is
 * a self-enchantment (see _ActiveConsumable) whose rider Succeed Instead has three uses per drink.
 */
export default class EssenceOfGreatRivers extends DDBEnricherData {

  static SUCCEED = "Succeed Instead";

  static EFFECT_ID = utils.namedIDStub("Essence of Great Rivers", { prefix: "eff" });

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
      itemActivity(EssenceOfGreatRivers.SUCCEED, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "When you fail a saving throw: succeed instead; after the third time the potion fades (use End Great Rivers)",
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "3" }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Essence of Great Rivers",
      endName: "End Great Rivers",
      effectId: EssenceOfGreatRivers.EFFECT_ID,
      description: "For 24 hours, when you fail a saving throw you can choose to succeed instead. You can do so three times before the potion fades.",
      activityRiders: [itemActivityId(EssenceOfGreatRivers.SUCCEED)],
    });
  }

}
