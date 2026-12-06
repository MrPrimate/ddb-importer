import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Khitania columnispicata (Dr Dhrolin's Dictionary of Dinosaurs), two records: the Paste, smeared on
 * a creature, gives Resistance to cold damage for 24 hours; the Seed, eaten, gives Immunity to cold
 * damage for 1 minute. DDB's parses applied nothing.
 */
export default class KhitaniaColumnispicata extends DDBEnricherData {

  get seed(): boolean {
    return (/Seed/i).test(this.ddbParser?.originalName ?? this.name);
  }

  override get activity(): IDDBActivityData {
    return {
      name: this.seed ? "Eat the Seeds" : "Smear the Paste",
      data: {
        duration: this.seed
          ? { value: "1", units: "minute", special: "", override: true }
          : { value: "24", units: "hour", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [this.seed
      ? {
        name: "Hyper-thermo-genetic: Cold Immunity",
        options: { transfer: false, durationSeconds: 60, description: "Immunity to cold damage." },
        changes: [helper.damageImmunityChange("cold")],
      }
      : {
        name: "Hyper-thermo-genetic: Cold Resistance",
        options: { transfer: false, durationSeconds: 86400, description: "Resistance to cold damage." },
        changes: [helper.damageResistanceChange("cold")],
      }];
  }

}
