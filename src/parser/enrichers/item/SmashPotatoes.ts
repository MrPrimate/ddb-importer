import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Smash Potatoes (The Griffon's Saddlebag: Book One): eating one lets your Unarmed Strikes made with a
 * hand roll 1d4 in place of their normal damage for 1 hour (Eat a Smash Potato, an enchantment on the
 * Unarmed Strike in place of DDB's damage activity). Each extra potato adds an hour, up to three before
 * a Long Rest (text).
 */
export default class SmashPotatoes extends DDBEnricherData {

  static EAT = "Eat a Smash Potato";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(SmashPotatoes.EAT, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        noConsumeTargets: false,
        addItemConsume: true,
        itemConsumeValue: "1",
        data: {
          duration: activityDuration({ units: "hour", value: "1" }),
          restrictions: { type: "weapon", allowMagical: true },
        } as Partial<I5eActivity>,
      }, {
        activationOverride: {
          type: "action",
          value: 1,
          condition: "Enchant your Unarmed Strike. Each additional potato eaten extends the duration by 1 hour; up to three before you finish a Long Rest",
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      type: "enchant",
      name: SmashPotatoes.EAT,
      activityMatch: SmashPotatoes.EAT,
      // above Martial Arts' custom die (priority 10); dnd5e adds @mod to a weapon's base damage only when
      // the formula lacks it
      changes: [
        helper.overrideChange("{} (Smash Potato)", 30, "name"),
        helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
        helper.overrideChange("1d4 + @mod", 30, "system.damage.base.custom.formula"),
      ],
      options: {
        durationSeconds: 3600,
        description: "Unarmed Strikes made with one of your hands roll 1d4 in place of their normal damage.",
      },
    }];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  // eating takes one from the stack rather than an item use
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
