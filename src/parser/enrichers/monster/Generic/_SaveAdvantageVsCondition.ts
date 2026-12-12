import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Shared base for traits granting save advantage against specific conditions
 * (Fey Ancestry, Brave, Dwarven Resilience and friends). AC5e's riderStatuses
 * sandbox map is populated from the effects the triggering activity applies, so
 * this automates the initial save; repeat saves to end an existing condition
 * have no activity context and stay manual.
 */
export default class _SaveAdvantageVsCondition extends DDBEnricherData {

  /** dnd5e status ids the trait grants save advantage against */
  get saveAdvantageStatuses(): string[] {
    return [];
  }

  /** extra AC5e condition clauses OR'd alongside the status checks */
  get saveAdvantageExtraConditions(): string[] {
    return [];
  }

  /** save abilities the advantage is limited to (Sure-Footed: Strength and Dexterity); empty for all */
  get saveAdvantageAbilities(): string[] {
    return [];
  }

  /** a trait imposing Disadvantage on those saves instead (the Shoggoth's Susceptible to Charm) */
  get saveDisadvantage(): boolean {
    return false;
  }

  /** what the advantage covers, for the effect description */
  get saveAdvantageLabel(): string {
    return this.saveAdvantageStatuses.join(", ");
  }

  override get effects(): IDDBEffectHint[] {
    const conditions = [
      ...this.saveAdvantageStatuses.map((status) => `riderStatuses.${status}`),
      ...this.saveAdvantageExtraConditions,
    ];
    if (conditions.length === 0) return [];
    const abilities = this.saveAdvantageAbilities.map((ability) => `ability.${ability}`);
    const value = abilities.length > 0
      ? `(${conditions.join(" || ")}) && (${abilities.join(" || ")})`
      : conditions.join(" || ");
    return [
      {
        options: {
          transfer: true,
          description: `${this.saveDisadvantage ? "Disadvantage" : "Advantage"} on saving throws against: ${this.saveAdvantageLabel}.${this.saveAdvantageStatuses.length > 0 ? " Automated for the initial save only; repeat saves to end a condition are not detected." : ""}`,
        },
        name: this.name,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            value,
            20,
            `flags.automated-conditions-5e.save.${this.saveDisadvantage ? "disadvantage" : "advantage"}`,
          ),
        ],
      },
    ];
  }

}
