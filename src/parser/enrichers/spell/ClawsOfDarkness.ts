import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { endSpellChanges, riders, selfEnchantCast } from "./_SelfEnchantSpell";
import { activityRange } from "../data/ActivityShapes";

/**
 * Growing the claws is a self-enchantment (see _SelfEnchantSpell). Its profile carries the Claw
 * Attack (a melee spell attack with a 10-foot reach) as an activity rider, so the attack only
 * appears while the spell lasts, and a "Claws of Darkness" effect on the caster as an effect rider
 * to show the claws are out.
 */
export default class ClawsOfDarkness extends DDBEnricherData {

  static CAST_ID = "ddbClawsDarkCast";

  static ATTACK_ID = "ddbClawsDarkAttk";

  static RIDER_EFFECT_ID = "ddbClawsDarkClaw";

  static PROFILE_ID = "ddbClawsDarkEnch";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return selfEnchantCast({ name: "Grow Claws", id: ClawsOfDarkness.CAST_ID, data: { sort: 1 } });
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Claw Attack",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: { type: "action", value: 1, condition: "While the claws last" },
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: activityRange({ units: "ft", value: "10", special: "Reach" }),
          generateAttack: true,
          attackOverride: { ability: "spellcasting", type: { value: "melee", classification: "spell" } },
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "cold", scalingMode: "none", scalingNumber: null }),
          ],
        },
        overrides: { id: ClawsOfDarkness.ATTACK_ID, data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Claws of Darkness",
        options: {
          transfer: true,
          durationSeconds: 60,
          description: "Claws of shadow with a reach of 10 feet grow from your fingers: make melee spell attacks with them (Claw Attack) that deal 1d10 cold damage.",
        },
        data: {
          _id: ClawsOfDarkness.RIDER_EFFECT_ID,
        },
      },
      {
        name: "Shadow Claws",
        type: "enchant",
        activityMatch: "Grow Claws",
        options: {
          durationSeconds: 60,
        },
        changes: endSpellChanges(ClawsOfDarkness.CAST_ID, "Dismiss Claws"),
        data: {
          _id: ClawsOfDarkness.PROFILE_ID,
          flags: {
            ddbimporter: riders({ activities: [ClawsOfDarkness.ATTACK_ID], effects: [ClawsOfDarkness.RIDER_EFFECT_ID] }),
          },
        },
      },
    ];
  }

}
