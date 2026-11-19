import _PassiveOptins from "./_PassiveOptins";

/**
 * Valda's Spire Player Pack 2 Pyromaniac. Flare Damage rerolls and adds a Fire damage die that rolls
 * its highest number, again on each further highest roll. With AC5e that is an opt-in exploding
 * (`x`) modifier on the fire parts of a damage roll. The feat caps the added dice at the
 * Proficiency Bonus, which a dice modifier cannot count, so the cap is left to the player. DDB's
 * Flare Damage activity and the feat's spells are kept.
 */
export default class Pyromaniac extends _PassiveOptins {

  get effectName(): string {
    return "Flare Damage";
  }

  get effectDescription(): string {
    return "Fire damage dice that roll their highest number are rolled again and added, up to a Proficiency Bonus number of extra dice.";
  }

  get optins(): { flag: string; name: string; description: string; keywords?: string }[] {
    return [
      {
        flag: "damage.modifier",
        name: "Flare Damage",
        description: "Fire damage dice explode on their highest number (up to Proficiency Bonus extra dice)",
        keywords: "modifier=x; addTo=types(fire)",
      },
    ];
  }

}
