import _AdvantageVirtue from "./_AdvantageVirtue";

/**
 * LotR The Language of Birds: advantage while outside. DDB's separate magical success action,
 * a LotR mechanic with no dnd5e equivalent, is kept as it is.
 */
export default class TheLanguageOfBirds extends _AdvantageVirtue {

  get virtueName(): string {
    return "The Language of Birds";
  }

  get virtueCircumstance(): string {
    return "Advantage while you are outside.";
  }

}
