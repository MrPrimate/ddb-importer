import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Durability (Obojima: Tales from the Tall Grass): for 1 minute you gain 10 Temporary Hit Points at
 * the start of each of your turns. Drinking is a self-enchantment (see _ActiveConsumable) whose rider,
 * Self-Repairing Skin, gives the 10 Temporary Hit Points, a special activation as it depends on the
 * potion lasting.
 */
export default class Durability extends DDBEnricherData {

  static SKIN = "Self-Repairing Skin";

  static EFFECT_ID = utils.namedIDStub("Durability", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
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
      itemActivity(Durability.SKIN, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "special",
        activationCondition: "At the start of each of your turns while the potion lasts (1 minute)",
        data: {
          healing: DDBEnricherData.basicDamagePart({ bonus: "10", types: ["temphp"] }),
          duration: instantDuration(),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Durability",
      endName: "End Durability",
      effectId: Durability.EFFECT_ID,
      description: "Your skin is as tough as thick leather: 10 Temporary Hit Points at the start of each of your turns for 1 minute.",
      activityRiders: [itemActivityId(Durability.SKIN)],
    });
  }

}
