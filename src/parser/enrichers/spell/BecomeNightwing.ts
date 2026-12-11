import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation, activitySave, activityTarget, activityTemplate, rangePatch, savePatch, targetPatch } from "../data/ActivityShapes";

/**
 * DDB rolls the breath's 5d6 cone as the cast. The cast gives the caster wings (a 60-foot flying
 * speed) for the duration; Nightwing Breath is a slot-free action with one use that recharges on a
 * 4-6. An activity's uses can only be spent by that activity, so the use sits on the spell (its
 * recharge button rolls it), and the cast "spends" minus the spent count to give each new casting a
 * charged breath. A copy DDB grants with uses of its own (a feature's free casting) keeps them, and
 * its breath carries the recharging use itself instead, which a recast does not refill.
 */
export default class BecomeNightwing extends DDBEnricherData {

  static rechargeUses(): I5eSystemLimitedUses {
    return { spent: 0, max: "1", recovery: [{ period: "recharge", type: "recoverAll", formula: "4" }] };
  }

  /** Whether DDB gave this copy of the spell limited uses of its own. */
  get hasDDBUses(): boolean {
    const parser = this.ddbParser as { limitedUse?: IDDBSpellLimitedUse | null; spellData?: { limitedUse?: IDDBSpellLimitedUse | null } } | undefined;
    return Boolean(parser?.limitedUse ?? parser?.spellData?.limitedUse);
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      ...(this.hasDDBUses ? {} : { addItemConsume: true, itemConsumeValue: "-@item.uses.spent" }),
      data: {
        save: savePatch({ ability: [] }),
        range: rangePatch({ units: "self", override: true }),
        target: targetPatch({ type: "self", override: true }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return this.hasDDBUses ? {} : { uses: BecomeNightwing.rechargeUses() };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const ownUses = this.hasDDBUses;
    return [
      slotFreeActivity({
        name: "Nightwing Breath",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: actionActivation("While you have the wings (Recharge 4-6)"),
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ type: "cone", size: "30" }),
        }),
        build: {
          generateRange: true,
          rangeOverride: SELF_RANGE,
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["dex"], calculation: "spellcasting" }),
          generateDamage: true,
          onSave: "half",
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 5, denomination: 6, type: "necrotic", scalingMode: "none", scalingNumber: null }),
          ],
          ...(ownUses ? { generateUses: true, usesOverride: BecomeNightwing.rechargeUses() } : {}),
        },
        overrides: ownUses ? { addActivityConsume: true } : { addItemConsume: true },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Become Nightwing",
        activityMatch: "Cast",
        options: {
          description: "You have wings of shadow: a flying speed of 60 feet, and the Nightwing Breath action.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("60", 20, "system.attributes.movement.speeds.fly"),
        ],
      },
    ];
  }

}
