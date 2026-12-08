import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Spirit Armor: poured on a creature that isn't wearing armor (DDB's bonus action touch utility), it
 * gives an AC of 15 for 1 hour while the creature wears no armor, its Dexterity modifier not added.
 * DDB's "set unarmored-armor-class 15" modifier is the whole AC, where the same modifier on other
 * items (Robe of the Archmagi's 5) is the amount above 10, so the parser's effect would give
 * 25 + Dexterity. An AC formula that only applies unarmored replaces it. Armor only pauses the
 * formula, but the effect ends when armor is donned, so it is removed by hand.
 */
export default class SpiritArmor extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return { activationCondition: "Poured on a creature that isn't wearing armor" };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Spirit Armor",
      changes: [DDBEnricherData.ChangeHelper.acUnarmoredFormulaAddChange("15")],
      options: {
        transfer: false,
        durationSeconds: 3600,
        description: "Your AC is 15 while you aren't wearing armor. The effect ends if you don armor: remove it then.",
      },
    }];
  }

}
