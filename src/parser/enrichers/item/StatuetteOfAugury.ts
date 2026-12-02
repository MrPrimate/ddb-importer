import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, itemCast, itemUses, setItemCastCharges, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Statuette of Augury (Phandelver and Below: The Shattered Obelisk): a non-evil creature grasping it
 * asks one question, answered as though it had cast augury, and can never activate it again. One use
 * with no recovery (another creature restores it by hand); the parsed utility stays as a fallback
 * when the spell is not in the compendium.
 */
export default class StatuetteOfAugury extends DDBEnricherData {

  static SPELL = "Augury";

  static FALLBACK = "Ask a Question";

  override get activity(): IDDBActivityData {
    return {
      name: StatuetteOfAugury.FALLBACK,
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
      activation: { type: "action", value: 1, condition: "A non-evil creature grasping the statuette asks one question, answered telepathically; once per creature" },
    } });
    dropCastFallback(this, StatuetteOfAugury.SPELL, StatuetteOfAugury.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
