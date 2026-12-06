import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Shootist Bandolier (Abomination Vaults): holds up to three Repeating Crossbow Magazines, and lets
 * you reload a Repeating Hand Crossbow from it as a single Bonus Action. It is not used up: DDB's
 * parse made it a one-use consumable spending itself.
 */
export default class ShootistBandolier extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Reload from the Bandolier",
      activationType: "bonus",
      activationCondition: "Reload a Repeating Hand Crossbow with a magazine from the bandolier. Only one shootist bandolier can be worn effectively at a time",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { uses: { spent: 0, max: "", recovery: [], autoDestroy: false } };
  }

}
