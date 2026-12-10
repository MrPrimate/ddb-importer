import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Rapid Withdrawal (Obojima: Tales from the Tall Grass): for 1 minute, whenever a hostile creature
 * damages you, you can use your Reaction to teleport up to 15 feet to an unoccupied space you can see.
 * Drinking is a self-enchantment (see _ActiveConsumable) whose rider is Withdraw, the Reaction.
 */
export default class RapidWithdrawal extends DDBEnricherData {

  static WITHDRAW = "Withdraw";

  static EFFECT_ID = utils.namedIDStub("Rapid Withdrawal", { prefix: "eff" });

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
      itemActivity(RapidWithdrawal.WITHDRAW, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "reaction",
        activationCondition: "When you take damage from a hostile creature: teleport up to 15 feet to an unoccupied space you can see",
        midiUseCondition: "reaction == 'isDamaged'",
        data: {
          range: { value: "15", units: "ft", special: "", override: true },
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Rapid Withdrawal",
      endName: "End Rapid Withdrawal",
      effectId: RapidWithdrawal.EFFECT_ID,
      description: "For 1 minute motes of pink light orbit you. Whenever you take damage from a hostile creature, you can use your Reaction to teleport up to 15 feet to an unoccupied space you can see.",
      activityRiders: [itemActivityId(RapidWithdrawal.WITHDRAW)],
    });
  }

}
