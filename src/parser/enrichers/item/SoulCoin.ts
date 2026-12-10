import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemFeature, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Soul Coin: 3 charges, an action and a charge to Drain Life (1d10 temporary hit points) or Query
 * the bound soul. Spending the last charge frees the soul and the coin rusts away; the coin is an
 * equipment item, which has no autoDestroy, so it is removed by hand. A non-evil carrier's
 * Disadvantage for carrying more coins than their Constitution modifier is by hand.
 */
export default class SoulCoin extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const drain = itemActivity("Drain Life", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: { duration: instantDuration() },
    }, {
      activationOverride: { type: "action", value: 1, condition: "Siphon away some of the bound soul's essence" },
    });
    return [
      {
        ...drain,
        build: {
          ...drain.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["temphp"] }),
        },
      },
      itemFeature("Query", {
        activationType: "action",
        charges: "1",
        condition: "Telepathically ask the bound soul a question; it answers truthfully, in a sentence or two, with what it knew in life",
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3");
  }

}
