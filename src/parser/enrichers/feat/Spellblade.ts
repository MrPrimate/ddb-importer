import _UsesOptin from "./_UsesOptin";

/**
 * Valda's Spire Player Pack 2 Spellblade. Channeled Attack adds the Intelligence, Wisdom or
 * Charisma modifier (minimum +1, the ability chosen each time) to a Strength or Dexterity attack
 * with a proficient weapon, a Proficiency Bonus number of times per Long Rest. With AC5e each
 * ability is its own opt-in on such attacks, spending one of the feat's uses. DDB's Channeled
 * Attack and Arcane Strike activities are kept.
 */
export default class Spellblade extends _UsesOptin {

  get optinName(): string {
    return "Channeled Attack";
  }

  get optinDescription(): string {
    return "Add this ability modifier (minimum +1) to a Strength or Dexterity attack with a proficient weapon";
  }

  get optinFlags(): { flag: string; keywords: string; name: string }[] {
    const attack = "(ability.str || ability.dex) && (actionType.mwak || actionType.rwak) && item.hasProficiency";
    return [
      { ability: "int", label: "Intelligence" },
      { ability: "wis", label: "Wisdom" },
      { ability: "cha", label: "Charisma" },
    ].map(({ ability, label }) => ({
      flag: "attack.bonus",
      keywords: `bonus=max(1, @abilities.${ability}.mod); ${attack}`,
      name: `Channeled Attack (${label})`,
    }));
  }

}
