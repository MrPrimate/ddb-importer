import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Ready Gunk (Lairs of Etharis, Grim Hollow Campaign Guide): a Bonus Action summons and equips an
 * item treated with the paste from within 30 feet; three uses, then the paste loses its potency. The
 * parse put a 30-foot area on it.
 */
export default class ReadyGunk extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Summon Item",
      activationType: "bonus",
      activationCondition: "A weapon, shield or other wielded item treated with the paste is within 30 feet of you: you summon and equip it",
      targetType: "object",
      targetCount: "1",
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: feetRange("30"),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
