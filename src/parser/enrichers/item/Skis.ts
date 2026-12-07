import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Skis (Northlands Worldbook): while worn you ignore deep-snow Difficult Terrain and move at double
 * Speed downhill in snow (by hand), and have Disadvantage on Dexterity checks and saves except those
 * about moving through snow (disable the effect for those).
 */
export default class Skis extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Skis",
      changes: [helper.disadvantageAbilityCheckChange("dex"), helper.disadvantageAbilitySaveChange("dex")],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "While wearing skis you ignore Difficult Terrain from deep snow and move at double your Speed going downhill in snow. You have Disadvantage on Dexterity saves and checks, except those related to moving through snow.",
      },
    }];
  }

}
