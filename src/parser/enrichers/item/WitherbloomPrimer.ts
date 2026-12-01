import StrixhavenPrimer from "./_StrixhavenPrimer";

/** Witherbloom Primer (Strixhaven: A Curriculum of Chaos): Intelligence (Nature) and Wisdom (Survival); the druid or wizard spell lists. */
export default class WitherbloomPrimer extends StrixhavenPrimer {

  override get skills(): { skill: string; ability: string; label: string }[] {
    return [
      { skill: "nat", ability: "int", label: "Intelligence (Nature)" },
      { skill: "sur", ability: "wis", label: "Wisdom (Survival)" },
    ];
  }

  override get spellLists(): string {
    return "druid or wizard";
  }

}
