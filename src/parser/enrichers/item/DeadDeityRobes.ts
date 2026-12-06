import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Dead Deity Robes (Dr Dhrolin's Dictionary of Dinosaurs): while attuned, your base Armor Class is
 * 13 + your Dexterity modifier if you are not wearing armour (an unarmored AC formula; DDB's change
 * applied it in armour too). The extra spell slot of your highest level, reset at each Long Rest,
 * is described.
 */
export default class DeadDeityRobes extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Dead Deity Robes",
      options: {
        transfer: true,
        description: "Without armour, your base Armor Class is 13 + your Dexterity modifier. You have an additional spell slot of your highest spell slot level, which replenishes after each Long Rest.",
      },
      changes: [DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("13 + @abilities.dex.mod")],
    }];
  }

}
