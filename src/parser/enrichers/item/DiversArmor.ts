import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Divers Armor (Obojima: Tales from the Tall Grass): your speed drops by 10 feet unless your Strength
 * score is 18 or more. dnd5e's armor Strength requirement does exactly that, so it is set to the
 * text's 18 (DDB's armor record has 16). The doubled Water Breathing duration is by hand.
 */
export default class DiversArmor extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { data: { system: { strength: 18 } } };
  }

}
