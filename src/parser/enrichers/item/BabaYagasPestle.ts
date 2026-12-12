import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId, itemUses, objectFormTransform } from "./_ItemActivities";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Baba Yaga's Pestle (Tasha's Cauldron of Everything), the pestle's own record: DDB's +3
 * quarterstaff, with 12 charges spent up to 3 at a time for 1d8 force each on a melee hit. Once on
 * your turn, with no action, it shrinks into a pestle or extends back into the quarterstaff: a
 * self-targeted Transform enchant whose pestle form can't attack or deal the charge damage.
 */
export default class BabaYagasPestle extends DDBEnricherData {

  static CHARGE_DAMAGE = "Charge Damage";

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return { noConsumeTargets: true };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "12", [{ period: "dawn", type: "recoverAll" }]);
  }

  /** Up to 3 charges on a melee hit, 1d8 force each; the pair's record shares it. */
  static get chargeDamage(): IDDBAdditionalActivity {
    return itemActivity(BabaYagasPestle.CHARGE_DAMAGE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      allowCritical: true,
      activationCondition: "When you hit with a melee attack using the pestle",
      targetType: "creature",
      targetCount: "1",
      rangeType: "any",
      addItemConsume: true,
      addScalingMode: "amount",
      addConsumptionScalingMax: "min(3,@item.uses.value)",
      data: {
        damage: damagePatch({
          includeBase: false,
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "force" })],
        }),
      },
    });
  }

  /**
   * The pestle form, shared with the pair's record: an improvised weapon that hides the attacks
   * and, by id, the charge damage, which needs a melee hit with the quarterstaff.
   */
  static get pestleForm(): ReturnType<typeof objectFormTransform> {
    const form = objectFormTransform({
      form: "Pestle",
      activationType: "special",
      condition: "Once during your turn while holding it (no action required): the quarterstaff shrinks into a 6-inch pestle, or the pestle extends back into a quarterstaff",
    });
    const helper = DDBEnricherData.ChangeHelper;
    const visibility = `system.activities.${itemActivityId(BabaYagasPestle.CHARGE_DAMAGE)}.visibility.level`;
    form.effect.changes = [
      ...(form.effect.changes ?? []),
      helper.overrideChange("1", 20, `${visibility}.min`),
      helper.overrideChange("0", 20, `${visibility}.max`),
    ];
    return form;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [BabaYagasPestle.chargeDamage, BabaYagasPestle.pestleForm.activity];
  }

  override get effects(): IDDBEffectHint[] {
    return [BabaYagasPestle.pestleForm.effect];
  }

}
