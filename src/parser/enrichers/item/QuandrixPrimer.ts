import StrixhavenPrimer from "./_StrixhavenPrimer";

/** Quandrix Primer (Strixhaven: A Curriculum of Chaos): Intelligence (Arcana) and Intelligence (Nature); the druid or wizard spell lists. */
export default class QuandrixPrimer extends StrixhavenPrimer {

  override get skills(): { skill: string; ability: string; label: string }[] {
    return [
      { skill: "arc", ability: "int", label: "Intelligence (Arcana)" },
      { skill: "nat", ability: "int", label: "Intelligence (Nature)" },
    ];
  }

  override get spellLists(): string {
    return "druid or wizard";
  }

}
