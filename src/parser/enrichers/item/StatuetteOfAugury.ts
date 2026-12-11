import DDBEnricherData from "../data/DDBEnricherData";
import { freeActivityWhenCast, itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Statuette of Augury (Phandelver and Below: The Shattered Obelisk): a non-evil creature grasping it
 * asks one question, answered as though it had cast augury, and can never activate it again. One use
 * with no recovery (another creature restores it by hand). The parsed utility spends it until a cast
 * exists, then spends nothing.
 */
export default class StatuetteOfAugury extends DDBEnricherData {

  static SPELL = "Augury";

  static USE = "Ask a Question";

  override get activity(): IDDBActivityData {
    return {
      name: StatuetteOfAugury.USE,
      activationCondition: "A non-evil creature grasping the statuette receives a telepathic answer, as though it had cast augury",
      addItemConsume: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(StatuetteOfAugury.SPELL)
      ? []
      : [itemCast(StatuetteOfAugury.SPELL, { charges: 1 })];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, [{ spell: StatuetteOfAugury.SPELL, charges: 1 }]);
    setItemCastDetails(this.data, { [StatuetteOfAugury.SPELL]: {
      activation: actionActivation("A non-evil creature grasping the statuette asks one question, answered telepathically; once per creature"),
    } });
    freeActivityWhenCast(this.data, StatuetteOfAugury.USE, StatuetteOfAugury.SPELL);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }
}
