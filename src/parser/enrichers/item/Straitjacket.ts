import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Straitjacket (Grim Hollow Campaign Guide): Disadvantage on attack rolls with weapons and Unarmed
 * Strikes (DDB's attack rule, kept), and while you wear no armor and wield no shield you add your
 * Intelligence modifier to your Armor Class: an unarmored formula of 10 + Dexterity + Intelligence.
 * Spells without costly components need no Somatic or Material components, by hand.
 */
export default class Straitjacket extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Straitjacket: Restrained Focus",
      changes: [DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("10 + @abilities.dex.mod + @abilities.int.mod", 20, true)],
      options: {
        transfer: true,
        description: "While not wearing armor or wielding a shield, you add your Intelligence modifier to your Armor Class.",
      },
    }];
  }

}
