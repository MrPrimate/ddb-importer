import BeastFormItem from "./_BeastFormItem";

/**
 * Wolfskin Cloak (Book of Ebon Tides): as an action, assume the form of a dire wolf, gaining its bite,
 * speed, AC and Keen Hearing and Smell while keeping your own ability scores, hit points and saving
 * throws.
 */
export default class WolfskinCloak extends BeastFormItem {

  get beast(): string {
    return "Dire Wolf";
  }

  get beastId(): number {
    return 16841;
  }

  get formName(): string {
    return "Assume Wolf Form";
  }

  // dnd5e copies the whole beast; the cloak grants only these
  override get formCondition(): string {
    return "You gain the dire wolf's bite, speed, AC and Keen Hearing and Smell, not its Pack Tactics";
  }

  get keep(): string[] {
    return ["physical", "mental", "saves", "hp", "tempHP", "bio", "class", "feats", "languages", "type"];
  }

}
