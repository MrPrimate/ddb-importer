import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { itemActivity, itemProperty, litWeaponEnchantment } from "./_ItemActivities";
import { activityTemplate, durationPatch, instantDuration, selfEnchant, selfRange, specialActivation, targetPatch, templatePatch, weaponRestrictions } from "../data/ActivityShapes";

/**
 * Caduceus Flail (The Griffon's Saddlebag: Book Two): a bonus action and the command word make the
 * flail glow (bright light 10 feet, dim 10 more) until spoken again, dropped or stowed. A glowing
 * hit on an undead deals an extra 1d8 radiant (its own damage roll; DDB's restriction attack). When
 * you use Channel Divinity while holding the glowing flail, hostile creatures in its bright light
 * take 1d8 + your spellcasting modifier radiant and friendly ones regain as much, and undead there
 * that fail the Channel Divinity's save are Blinded until the end of your next turn.
 */
export default class CaduceusFlail extends WeaponProperties {

  static GLOW = "Glow";
  static PULSE = "Radiant Pulse";
  static MEND = "Healing Pulse";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const channel = "When you use your Channel Divinity while holding the glowing flail, before its other effects";
    return [
      itemActivity(CaduceusFlail.GLOW, DDBEnricherData.ACTIVITY_TYPES.ENCHANT, {
        noeffect: false,
        activationType: "bonus",
        activationCondition: "Speak the command word; the glow lasts until you speak it again or drop or stow the flail",
        data: {
          enchant: selfEnchant(),
          restrictions: weaponRestrictions({ allowMagical: true }),
          duration: durationPatch({ units: "spec", value: "", special: "Until you speak the command word again or drop or stow the flail" }),
        },
      }),
      itemProperty("Undead Bane", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["radiant"] })],
        condition: "When you hit an undead with the glowing flail",
        noeffect: true,
      }),
      itemProperty(CaduceusFlail.PULSE, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@attributes.spell.mod", types: ["radiant"] })],
        condition: `${channel}: hostile creatures in the flail's bright light; undead there that fail the Channel Divinity's save are Blinded until the end of your next turn`,
        template: activityTemplate({ type: "radius", size: "10" }),
        range: selfRange(),
      }),
      itemActivity(CaduceusFlail.MEND, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        noTemplate: false,
        data: {
          // the same amount the Radiant Pulse rolled, entered as the situational bonus
          healing: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: specialActivation(`${channel}: friendly creatures in the flail's bright light regain hit points equal to the Radiant Pulse's roll: enter that total as the situational bonus`),
        targetOverride: targetPatch({
          type: "ally",
          count: "",
          choice: false,
          template: templatePatch({ type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
        rangeOverride: selfRange(),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...litWeaponEnchantment({
        name: "Caduceus Flail: Glowing",
        activity: CaduceusFlail.GLOW,
        endName: "Douse the Glow",
        changes: [],
        light: { bright: 10, dim: 20 },
        description: "The flail sheds bright light in a 10-foot radius and dim light for an additional 10 feet. A hit on an undead deals an extra 1d8 radiant damage.",
      }),
      {
        name: "Caduceus Flail: Blinded",
        activityMatch: CaduceusFlail.PULSE,
        statuses: ["Blinded"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceEnd",
          description: "An undead in the flail's bright light that failed your Channel Divinity's saving throw is Blinded until the end of your next turn.",
        },
      },
    ];
  }

}
