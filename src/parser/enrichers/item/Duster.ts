import _SimpleUtility from "./_SimpleUtility";

/**
 * Duster (Exploring Eberron): a Magic action cleans an area no larger than 1 cubic foot within 10
 * feet. DDB's parse placed a 10-foot area on you.
 */
export default class Duster extends _SimpleUtility {

  get utilityName(): string {
    return "Clean";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return { type: "action", condition: "While holding the wand: instantly clean an area no larger than 1 cubic foot of dirt and grime" };
  }

  override get utilityRange(): string | null {
    return "10";
  }

}
