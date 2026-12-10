import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { permanentDuration, specialDuration } from "../data/ActivityShapes";

/**
 * Traitor's Gauntlet (The Griffon's Saddlebag: Book Two): while worn, your unarmed strikes with your
 * hands are magic and deal 1d8 necrotic (Gauntlet Strikes, an enchantment on your Unarmed Strike). A
 * bonus action and the command word make a nonmagical melee weapon held in the gauntlet's hand magic
 * until you throw, drop or stow it: its hits deal necrotic damage in place of their own type and an
 * extra 1d8 fire (Dark Flames, an enchantment on the weapon). The curse keeps the gloves on and gives
 * Disadvantage on Insight and Persuasion checks to interact with friendly creatures (an AC5e opt-in,
 * with a disabled fallback); you can't take the Help action.
 */
export default class TraitorsGauntlet extends DDBEnricherData {

  static STRIKES = "Gauntlet Strikes";

  static FLAMES = "Dark Flames";

  static CURSE = "Traitor's Gauntlet: Curse";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: TraitorsGauntlet.STRIKES,
      activationType: "special",
      activationCondition: "Enchant your Unarmed Strike while you wear the gloves and gauntlet: only strikes with your hands are affected",
      overrideActivation: true,
      data: {
        duration: permanentDuration(),
        restrictions: { type: "weapon", allowMagical: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(TraitorsGauntlet.FLAMES, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationCondition: "Speak the command word while holding a nonmagical melee weapon in the gauntlet's hand",
        data: {
          duration: specialDuration("Until you throw, drop or stow the weapon"),
          restrictions: { type: "weapon", allowMagical: false, categories: ["simpleM", "martialM"] },
        },
      }, {
        activationOverride: { type: "bonus", value: 1, condition: "" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const when = "Interacting with a friendly creature";
    const description = "Cursed: you can't remove the gloves, are unwilling to part with the gauntlet, and can't take the Help action. You have Disadvantage on Wisdom (Insight) and Charisma (Persuasion) checks made to interact with friendly creatures.";
    return [
      {
        type: "enchant",
        name: TraitorsGauntlet.STRIKES,
        activityMatch: TraitorsGauntlet.STRIKES,
        // above Martial Arts' custom die (priority 10); dnd5e adds @mod to a weapon's base damage
        // only when the formula lacks it
        changes: [
          helper.overrideChange("{} (Traitor's Gauntlet)", 30, "name"),
          helper.overrideChange("true", 30, "system.damage.base.custom.enabled"),
          helper.overrideChange("1d8 + @mod", 30, "system.damage.base.custom.formula"),
          helper.overrideChange("necrotic", 30, "system.damage.base.types"),
          helper.unsignedAddChange("mgc", 20, "system.properties"),
        ],
        options: { durationSeconds: null, expiry: null, description: "Unarmed strikes with your hands are magic and deal 1d8 + modifier necrotic damage." },
      },
      {
        type: "enchant",
        name: TraitorsGauntlet.FLAMES,
        activityMatch: TraitorsGauntlet.FLAMES,
        changes: [
          helper.overrideChange("{} (Dark Flames)", 30, "name"),
          helper.overrideChange("necrotic", 30, "system.damage.base.types"),
          helper.unsignedAddChange("mgc", 20, "system.properties"),
          helper.unsignedAddChange(JSON.stringify({ number: 1, denomination: 8, bonus: "", types: ["fire"] }), 20, "activities[attack].damage.parts"),
        ],
        options: { durationSeconds: null, expiry: null, description: "Magic and wreathed in dark flames: hits deal necrotic damage instead of the weapon's normal damage type, and an extra 1d8 fire damage." },
      },
      {
        name: TraitorsGauntlet.CURSE,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange(`optin; skill.ins || skill.per; name=${TraitorsGauntlet.CURSE}; description=${when}`, 20, "flags.automated-conditions-5e.skill.disadvantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: TraitorsGauntlet.CURSE,
        ac5eNever: true,
        changes: [
          helper.rollModeChange("system.skills.ins.roll.mode", helper.DISADVANTAGE),
          helper.rollModeChange("system.skills.per.roll.mode", helper.DISADVANTAGE),
        ],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying check.` },
      },
    ];
  }

}
