import { itemUses } from "./_ItemActivities";
import BeastFormItem from "./_BeastFormItem";

/**
 * Serpent Hide (Book of Ebon Tides): speak the command word to take the form of a giant constrictor
 * snake for as long as you like; once you return to your normal form it can't be used again until
 * after a long rest. The text keeps none of your statistics, so the form keeps only your mind and
 * identity, as Wild Shape does.
 */
export default class SerpentHide extends BeastFormItem {

  get beast(): string {
    return "Giant Constrictor Snake";
  }

  get beastId(): number {
    return 16878;
  }

  get formName(): string {
    return "Assume Serpent Form";
  }

  override get formCondition(): string {
    return "Speak the command word; once you return to your normal form, the hide can't be used again until after a long rest";
  }

  get keep(): string[] {
    return ["mental", "bio", "class", "feats", "languages", "type"];
  }

  override get activity(): IDDBActivityData {
    // a character import has no parsed pool, and the hide's parse builds no activity to take one
    return { ...super.activity, addItemConsume: true };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "lr", type: "recoverAll", formula: "" }]);
  }

}
