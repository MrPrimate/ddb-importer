import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivityId, itemFeature } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { feetRange } from "../data/ActivityShapes";

/**
 * Defender Honey (Northlands Worldbook): for 10 minutes the eater can use a Reaction to become the
 * target of an attack that would hit an ally within 5 feet, with the same roll. Eating it is a
 * self-enchantment lasting the 10 minutes (see _ActiveConsumable), whose rider is that reaction
 * (Interpose).
 */
export default class DefenderHoney extends DDBEnricherData {

  static INTERPOSE = "Interpose";

  static EFFECT_ID = "ddbDefenderHoney";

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
      name: "Eat",
      activationType: "bonus",
      duration: { value: "10", units: "minute" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(DefenderHoney.INTERPOSE, {
        activationType: "reaction",
        condition: "An attack would hit an ally within 5 feet of you: it targets you instead, with the same attack roll",
        targetCreature: true,
        range: feetRange("5"),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Defender Honey",
      drinkName: "Eat",
      endName: "End Defender Honey",
      effectId: DefenderHoney.EFFECT_ID,
      description: "For 10 minutes, when an attack would hit an ally within 5 feet of you, you can use your Reaction to become its target instead, with the same attack roll (Interpose).",
      activityRiders: [itemActivityId(DefenderHoney.INTERPOSE)],
    });
  }

}
