import RandomTableItem from "./_RandomTableItem";

/**
 * Cloche of Surprise Treats (The Griffon's Saddlebag: Book Two): an action lifts the cloche and a
 * d12 picks the meal: 1 a day's meal for one creature, 2-5 twice the roll in goodberry berries,
 * 6-12 a heroes' feast for as many creatures as the roll. It then can't be used again for as many
 * days as the roll, a wait dnd5e has no period for, so it is by hand.
 */
export default class ClocheOfSurpriseTreats extends RandomTableItem {

  get tableFormula(): string {
    return "1d12";
  }

  get rollName(): string {
    return "Lift the Cloche";
  }

  override get rollActivation(): TActivationCost {
    return "action";
  }

  override get rollCondition(): string {
    return "Speak the command word and lift the cloche: 1 a day's meal for one creature; 2-5 berries (twice the roll) that each work as a goodberry for 10 days; 6-12 a heroes' feast for as many creatures as the roll. It can't be used again until as many days as the roll have passed (by hand)";
  }

}
