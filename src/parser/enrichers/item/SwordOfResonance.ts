import WeaponProperties from "./_WeaponProperties";
import DDBEnricherData from "../data/DDBEnricherData";
import { attunedProficiencyChange, weaponDamageEnchantment, weaponStrike } from "./_ItemActivities";

/**
 * Sword of Resonance (The Griffon's Saddlebag: Book One, attunement by a Bard): a +2 finesse longsword
 * that is also a Musical Instrument and Spellcasting Focus, which you are proficient with while attuned (a
 * self-enchantment setting the sword's own proficiency; the instrument proficiency is description only). After you expend a use
 * of Bardic Inspiration while holding it, your next hit with it before the end of your next turn deals an
 * extra 1d6 Thunder (Resonant Strike, in place of DDB's Restriction attack).
 */
export default class SwordOfResonance extends WeaponProperties {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      weaponStrike("Resonant Strike", {
        parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["thunder"] })],
        condition: "The first hit with the sword before the end of your next turn after you expend a use of Bardic Inspiration while holding it",
        requireMagic: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      weaponDamageEnchantment("Sword of Resonance: Proficiency", [attunedProficiencyChange()], {
        description: "While you are attuned to the sword, you are proficient with it (and with it as a Musical Instrument).",
      }),
    ];
  }

}
