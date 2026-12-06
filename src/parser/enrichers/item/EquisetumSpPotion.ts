import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Equisetum sp. Potion (Dr Dhrolin's Dictionary of Dinosaurs): brewed from fresh shoots it heals
 * 1d4 + 1; the "Incorrectly Harvested" record, brewed from mature plants, leaves the drinker
 * Poisoned for 24 hours. DDB's parse was a utility for both. The DC 10 Nature check to tell the
 * shoots apart is part of harvesting, before the potion exists.
 */
export default class EquisetumSpPotion extends DDBEnricherData {

  static DRINK = "Drink";

  get toxic(): boolean {
    return (/Incorrectly Harvested/i).test(this.ddbParser?.originalName ?? this.name);
  }

  override get type(): IDDBActivityType {
    return this.toxic ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: EquisetumSpPotion.DRINK,
      data: {
        ...(this.toxic
          ? { duration: { value: "24", units: "hour", special: "", override: true } }
          : {
            healing: DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "1", type: "healing" }),
            duration: { value: "", units: "inst", special: "", override: true },
          }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.toxic) return [];
    return [{
      name: "Toxic Maturity",
      activityMatch: EquisetumSpPotion.DRINK,
      statuses: ["Poisoned"],
      options: { transfer: false, durationSeconds: 86400, description: "Poisoned for 24 hours by a potion brewed from mature horsetails." },
    }];
  }

}
