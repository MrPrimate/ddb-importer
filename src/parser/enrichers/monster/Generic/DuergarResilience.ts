import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/**
 * Duergar Resilience: the list differs between printings ("poison, spells, and illusions, as well as
 * to resist being charmed or paralyzed", "spells and the charmed, paralyzed, and poisoned
 * conditions", "poison" alone), so the statuses and extras are read from the text. Illusions that
 * are not spells have nothing AC5e can test, so only the spell part is covered.
 */
export default class DuergarResilience extends _SaveAdvantageVsCondition {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/\s+/g, " ").toLowerCase();
  }

  /** 2014 "against poison" covers the condition as well as the damage, as Dwarven Resilience does */
  get againstPoison(): boolean {
    return (/against poison\b/).test(this.text);
  }

  override get saveAdvantageStatuses(): string[] {
    return ["charmed", "paralyzed", "poisoned"]
      .filter((status) => this.text.includes(status) || (status === "poisoned" && this.againstPoison));
  }

  override get saveAdvantageExtraConditions(): string[] {
    const extras: string[] = [];
    if (this.againstPoison) extras.push("damageTypes.poison");
    if ((/\bspells\b/).test(this.text)) extras.push("isSpell");
    return extras;
  }

  override get saveAdvantageLabel(): string {
    const labels = [...this.saveAdvantageStatuses];
    if (this.againstPoison) labels.unshift("poison");
    if (this.saveAdvantageExtraConditions.includes("isSpell")) labels.unshift("spells");
    return labels.join(", ");
  }

}
