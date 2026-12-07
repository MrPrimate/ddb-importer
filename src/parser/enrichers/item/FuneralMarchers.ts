import _SimpleUtility from "./_SimpleUtility";

/**
 * Funeral Marchers (The Griffon's Saddlebag: Book One): reduced to 0 Hit Points and Unconscious, you can
 * stay standing instead of falling Prone, and while standing you can walk up to 10 feet on your turn
 * after a Death Saving Throw (Stand Unconscious).
 */
export default class FuneralMarchers extends _SimpleUtility {

  get utilityName(): string {
    return "Stand Unconscious";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return {
      type: "special",
      condition: "You gain the Unconscious condition from being reduced to 0 Hit Points: you don't fall Prone, and while standing you can walk up to 10 feet on your turn after a Death Saving Throw",
    };
  }

}
