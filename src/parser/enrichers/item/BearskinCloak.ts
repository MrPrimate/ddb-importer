import BeastFormItem from "./_BeastFormItem";

/**
 * Bearskin Cloak (Book of Ebon Tides): as an action, assume the form of a brown bear, gaining its
 * attacks, AC and speeds while keeping your own ability scores, hit points and saving throws.
 */
export default class BearskinCloak extends BeastFormItem {

  get beast(): string {
    return "Brown Bear";
  }

  get beastId(): number {
    return 16816;
  }

  get formName(): string {
    return "Assume Bear Form";
  }

  // dnd5e copies the whole beast; the cloak grants only these
  override get formCondition(): string {
    return "You gain the brown bear's attacks (including Multiattack), AC and speeds, not its Keen Smell";
  }

  get keep(): string[] {
    return ["physical", "mental", "saves", "hp", "tempHP", "bio", "class", "feats", "languages", "type"];
  }

}
