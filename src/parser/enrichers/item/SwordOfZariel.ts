import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, litWeaponEnchantment, weaponDamageBonus, weaponDamageEnchantment, weaponRange } from "./_ItemActivities";
import { activityDuration, bonusActivation, durationPatch, instantDuration, selfEnchant, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Sword of Zariel, an artifact longsword. DDB's modifiers give the attunement transformation's
 * Celestial, necrotic and radiant resistance, Charisma 20, a 90 foot flying speed, 60 foot
 * truesight and Truth Seer's Advantage on Insight; the wings also hover.
 *
 * - Searing Radiance: an extra 2d8 radiant on a hit, or 3d10 wielded two-handed. DDB restricts the
 *   2d8 to the two-handed clause, which the parser builds as a second attack; the dice are damage
 *   rules on the sword gated on the attack mode instead. An evil creature taking it makes a DC 17
 *   Constitution save or is blinded until the end of its next turn.
 * - Holy Light: bright light in a 5-foot radius and dim for 5 more while equipped, or 15 and 15
 *   more when a bonus action intensifies it (a self enchantment whose transfer rider carries the
 *   light, so it follows the sword). Fiends have Disadvantage on attack rolls made within
 *   the bright light: with AC5e an aura on the wielder. The sword requires attunement, so dnd5e
 *   suppresses the transfer light (and its aura) until it is attuned; the transformation makes an
 *   attuned wielder the normal case.
 */
export default class SwordOfZariel extends WeaponProperties {

  static INTENSIFY = "Intensify Holy Light";

  static SEARING = "Searing Radiance";

  override get activity(): IDDBActivityData {
    return { noeffect: true, data: { duration: activityDuration({ units: "", value: null }) } };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(SwordOfZariel.SEARING, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "17" },
        condition: "An evil creature that takes the sword's radiant damage",
        range: weaponRange(this),
        data: { duration: instantDuration() },
      }),
      itemActivity(SwordOfZariel.INTENSIFY, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you reduce the glow to its normal intensity" }),
        },
      }, {
        activationOverride: bonusActivation("Intensify the sword's light; using it again (Dim Holy Light) returns it to its normal glow"),
      }),
    ];
  }

  /** The sword's light, and with AC5e the fiends' Disadvantage on attacks within its bright light. */
  static holyLight(name: string, bright: number, description: string, options: IDDBEffectHint["options"]): IDDBEffectHint {
    const helper = DDBEnricherData.ChangeHelper;
    return {
      name,
      options: { ...options, description },
      tokenChanges: [
        helper.upgradeChange(bright, 20, "token.light.bright"),
        helper.upgradeChange(bright * 2, 20, "token.light.dim"),
        helper.overrideChange("#fff4c2", 20, "token.light.color"),
        helper.overrideChange("0.3", 20, "token.light.alpha"),
      ],
      ac5eChanges: [
        helper.ac5eChange(
          `radius=${bright}; includeSelf; wallsBlock; rollingActor.creatureType.includes('fiend')`,
          20,
          "flags.automated-conditions-5e.aura.attack.disadvantage",
        ),
      ],
    };
  }

  /**
   * The intensified light as a self enchantment (the Moon-Touched Sword's shape): its light and
   * fiend aura ride a transfer rider on the sword, so they follow the sword rather than whoever
   * used the activity, and using the renamed activity again ends it.
   */
  static intensifiedLight(): IDDBEffectHint[] {
    const description = "The sword sheds bright light in a 15-foot radius and dim light for an additional 15 feet. Fiends have Disadvantage on attack rolls made within its bright light.";
    const [enchantment, rider] = litWeaponEnchantment({
      name: "Sword of Zariel: Intensified Holy Light",
      activity: SwordOfZariel.INTENSIFY,
      endName: "Dim Holy Light",
      changes: [],
      light: { bright: 15, dim: 30, color: "#fff4c2" },
      description,
    });
    const aura = SwordOfZariel.holyLight("", 15, description, {}).ac5eChanges;
    return [enchantment, { ...rider, ac5eChanges: aura }];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const twoHanded: IEffectChangeFilter = { k: "roll.attack.mode", o: "exact", v: "twoHanded" };
    return [
      weaponDamageEnchantment(
        "Sword of Zariel: Searing Radiance",
        [
          weaponDamageBonus(this, "2d8[radiant]", [{ o: "NOT", v: twoHanded }]),
          weaponDamageBonus(this, "3d10[radiant]", [twoHanded]),
        ],
        { description: "The sword deals an extra 2d8 radiant damage to any creature it hits, or 3d10 radiant damage if you're wielding it with two hands." },
      ),
      {
        name: "Sword of Zariel: Blinded",
        activityMatch: SwordOfZariel.SEARING,
        statuses: ["Blinded"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "targetEnd",
          description: "Blinded until the end of its next turn.",
        },
      },
      {
        name: "Sword of Zariel: Feathered Wings",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Your feathered wings let you hover." },
        changes: [helper.overrideChange("true", 20, "system.attributes.movement.hover")],
      },
      SwordOfZariel.holyLight(
        "Sword of Zariel: Holy Light",
        5,
        "The sword sheds bright light in a 5-foot radius and dim light for an additional 5 feet. Fiends have Disadvantage on attack rolls made within its bright light.",
        { transfer: true, durationSeconds: null, expiry: null },
      ),
      ...SwordOfZariel.intensifiedLight(),
    ];
  }

}
