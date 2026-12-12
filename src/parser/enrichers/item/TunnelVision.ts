import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRange, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Tunnel Vision (Obojima: Tales from the Tall Grass): for 1 minute, the first time on each of your
 * turns that you hit with a weapon attack, the target takes an extra 1d12 damage of the weapon's
 * type, and you take a -2 penalty to AC. Drinking is a self-enchantment (see _ActiveConsumable) whose
 * rider effect carries the AC penalty and whose rider Fixated Strike rolls the 1d12 (pick the
 * weapon's damage type when applying it).
 */
export default class TunnelVision extends DDBEnricherData {

  static STRIKE = "Fixated Strike";

  static EFFECT_ID = utils.namedIDStub("Tunnel Vision", { prefix: "eff" });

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
      itemActivity(TunnelVision.STRIKE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "The first time you hit a target with a weapon attack on each of your turns: the same damage type as the weapon's",
        targetType: "creature",
        targetCount: "1",
        allowCritical: true,
        data: {
          damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, types: DDBEnricherData.allDamageTypes() })] }),
          range: activityRange({ units: "spec", value: "", special: "The creature you hit" }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Tunnel Vision",
      endName: "End Tunnel Vision",
      effectId: TunnelVision.EFFECT_ID,
      description: "For 1 minute the first time you hit a target with a weapon attack on each of your turns, it takes an extra 1d12 damage of the same type, and you take a -2 penalty to AC.",
      activityRiders: [itemActivityId(TunnelVision.STRIKE)],
      riderEffect: {
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("-2", 20, "system.attributes.ac.bonus")],
      },
    });
  }

}
