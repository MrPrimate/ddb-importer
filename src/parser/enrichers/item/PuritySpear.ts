import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import {
  castFallbacks, dropCastFallbacks, itemHeal, offMidiHitPath, setItemCastDetails, weaponStrike,
} from "./_ItemActivities";

/**
 * Purity Spear (The Griffon's Saddlebag: Book One): a +2 spear with 10 charges, 1d6 + 4 back at dawn
 * (DDB's). Attuned: Immunity to Poison damage and the Poisoned condition (DDB's effect), Advantage on
 * Constitution and Wisdom saves against spells and other magical effects (an AC5e or midi flag), and
 * curses are suppressed (text). Charges cast calm emotions (2), detect evil and good (1), dispel evil and
 * good (5), greater restoration (5), misty step (2) or purify food and drink (1) at DC 17. A Magic action
 * and a charge heal a touched creature 2d8 + 2 and end Poisoned (Purifying Touch). Moving 20 feet
 * straight before a melee hit adds 2d8 Piercing damage (Charge, in place of DDB's Restriction attack).
 */
export default class PuritySpear extends WeaponProperties {

  static CASTS = [
    { spell: "Calm Emotions", charges: 2, dc: 17 },
    { spell: "Detect Evil and Good", charges: 1 },
    { spell: "Dispel Evil and Good", charges: 5, dc: 17 },
    { spell: "Greater Restoration", charges: 5 },
    { spell: "Misty Step", charges: 2 },
    { spell: "Purify Food and Drink", charges: 1 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Charge", {
        parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, type: "piercing" })],
        condition: "You move at least 20 feet in a straight line toward the target immediately before hitting it with a melee attack roll using the spear",
        requireMagic: true,
      }),
      offMidiHitPath(itemHeal("Purifying Touch", DDBEnricherData.basicDamagePart({ number: 2, denomination: 8, bonus: "2", type: "healing" }), {
        activationType: "action",
        condition: "Touch a creature with the spear: it regains the Hit Points, and the Poisoned condition ends on it",
        selfTarget: false,
        targetCount: "1",
        range: { value: null, units: "touch" },
        charges: "1",
      })),
      ...castFallbacks(PuritySpear.CASTS).map(offMidiHitPath),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.stopDefaultActivity) return [];
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Purity Spear: Warding",
      midiChanges: [
        helper.customChange("1", 5, "flags.midi-qol.magicResistance.con"),
        helper.customChange("1", 5, "flags.midi-qol.magicResistance.wis"),
      ],
      ac5eChanges: [
        helper.ac5eChange("(ability.con || ability.wis) && (isSpell || isMagical)", 20, "flags.automated-conditions-5e.save.advantage"),
      ],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Advantage on Constitution and Wisdom saving throws against spells and other magical effects. You are immune to being cursed, and curses already on you are suppressed while you stay attuned.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(PuritySpear.CASTS.map((cast) => [cast.spell, { dc: 17 }])));
    dropCastFallbacks(this, PuritySpear.CASTS.map((cast) => cast.spell));
  }

}
