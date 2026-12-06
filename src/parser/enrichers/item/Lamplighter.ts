import _SimpleUtility from "./_SimpleUtility";

/**
 * Lamplighter (Exploring Eberron): a Magic action lights or snuffs out a candle, torch, small campfire
 * or similar flame within 10 feet. DDB's parse placed a 10-foot area on you.
 */
export default class Lamplighter extends _SimpleUtility {

  get utilityName(): string {
    return "Light or Snuff";
  }

  get utilityActivation(): { type: TActivationCost; condition: string } {
    return { type: "action", condition: "While holding the wand: instantly light or snuff out a candle, torch, small campfire or similar source of flame" };
  }

  override get utilityRange(): string | null {
    return "10";
  }

}
