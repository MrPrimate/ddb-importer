import StrixhavenPrimer from "./_StrixhavenPrimer";

/** Lorehold Primer (Strixhaven: A Curriculum of Chaos): Intelligence (History) and Intelligence (Religion); the cleric or wizard spell lists. */
export default class LoreholdPrimer extends StrixhavenPrimer {

  override get skills(): { skill: string; ability: string; label: string }[] {
    return [
      { skill: "his", ability: "int", label: "Intelligence (History)" },
      { skill: "rel", ability: "int", label: "Intelligence (Religion)" },
    ];
  }

  override get spellLists(): string {
    return "cleric or wizard";
  }

}
