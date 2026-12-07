import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/**
 * "Advantage on saving throws against being poisoned" (or "made to resist being poisoned") covers
 * the condition; the older "against poison" also covers poison damage, as Dwarven Resilience does.
 * Text naming neither gets no effect.
 */
export default class Resilience extends _SaveAdvantageVsCondition {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/\s+/g, " ");
  }

  get #poisonWording(): "condition" | "poison" | null {
    const match = (/\badvantage on saving throws (?:against|made to resist) (being poisoned|poison)\b/i).exec(this.text);
    if (!match) return null;
    return match[1].toLowerCase() === "poison" ? "poison" : "condition";
  }

  override get saveAdvantageStatuses(): string[] {
    return this.#poisonWording ? ["poisoned"] : [];
  }

  override get saveAdvantageExtraConditions(): string[] {
    return this.#poisonWording === "poison" ? ["damageTypes.poison"] : [];
  }

  override get saveAdvantageLabel(): string {
    return this.#poisonWording === "poison" ? "poison" : "being poisoned";
  }

}
