import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Catspeed (Obojima: Tales from the Tall Grass): once within the next 24 hours, when you take the
 * Attack action you can make two additional attacks as part of it, which ends the potion; until then
 * you can purr like a cat. Drinking is a self-enchantment (see _ActiveConsumable) whose rider marks
 * the extra attacks, rolled from your weapons, with one use of its own.
 */
export default class Catspeed extends DDBEnricherData {

  static ATTACKS = "Two Extra Attacks";

  static EFFECT_ID = utils.namedIDStub("Catspeed", { prefix: "eff" });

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
      itemActivity(Catspeed.ATTACKS, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "When you take the Attack action: make two additional attacks as part of it (roll them from your weapons), then the potion ends (use End Catspeed)",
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
      name: "Catspeed",
      endName: "End Catspeed",
      effectId: Catspeed.EFFECT_ID,
      description: "Once within 24 hours, when you take the Attack action, you can make two additional attacks as part of that action, which ends the potion. Until then you can purr like a cat.",
      activityRiders: [itemActivityId(Catspeed.ATTACKS)],
    });
  }

}
