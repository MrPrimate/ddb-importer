import StrixhavenPrimer from "./_StrixhavenPrimer";

/** Prismari Primer (Strixhaven: A Curriculum of Chaos): Dexterity (Acrobatics) and Charisma (Performance); the bard or sorcerer spell lists. */
export default class PrismariPrimer extends StrixhavenPrimer {

  override get skills(): { skill: string; ability: string; label: string }[] {
    return [
      { skill: "acr", ability: "dex", label: "Dexterity (Acrobatics)" },
      { skill: "prf", ability: "cha", label: "Charisma (Performance)" },
    ];
  }

  override get spellLists(): string {
    return "bard or sorcerer";
  }

}
