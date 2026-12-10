import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, itemCast, setItemCastDetails, setItemCastUses, itemUses, shippedItemSpellNames } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Fortune's Flower (The Griffon's Saddlebag: Book Two): five petals, the item's uses, never regained.
 * A consumable kept once its last petal is spent, so the augury that petal may recreate can still be
 * cast.
 * An action pulls one off and drops it: a 5 percent chance (a d100 of 5 or lower) that it glimmers
 * and recreates augury, a free cast whose condition says so. A glimmering petal grows 1d6 new flowers
 * after 30 days in suitable ground; a picked flower withers after 7 days (text).
 */
export default class FortunesFlower extends DDBEnricherData {

  static SPELL = "Augury";
  static CONDITION = "Only when a dropped petal glimmers (a d100 of 5 or lower): a rune burns into it, recreating augury";

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Drop a Petal",
      activationType: "action",
      activationCondition: "Pull off and drop one of the flower's petals: on a d100 of 5 or lower it glimmers and recreates augury, and 1d6 new fortune's flowers grow there after 30 days if the ground suits them",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        roll: { prompt: false, visible: true, formula: "1d100", name: "Glimmer (5 or lower)" },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(shippedItemSpellNames(this).includes(FortunesFlower.SPELL) ? [] : [itemCast(FortunesFlower.SPELL)]),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "5");
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { unlimited: [FortunesFlower.SPELL] });
    setItemCastDetails(this.data, {
      [FortunesFlower.SPELL]: { activation: { type: "special", value: null, condition: FortunesFlower.CONDITION } },
    });
  }
}
