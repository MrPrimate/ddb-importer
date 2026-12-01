import StrixhavenPrimer from "./_StrixhavenPrimer";

/** Silverquill Primer (Strixhaven: A Curriculum of Chaos): Charisma (Intimidation) and Charisma (Persuasion); the bard or cleric spell lists. */
export default class SilverquillPrimer extends StrixhavenPrimer {

  override get skills(): { skill: string; ability: string; label: string }[] {
    return [
      { skill: "itm", ability: "cha", label: "Charisma (Intimidation)" },
      { skill: "per", ability: "cha", label: "Charisma (Persuasion)" },
    ];
  }

  override get spellLists(): string {
    return "bard or cleric";
  }

}
