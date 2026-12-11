import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRange, instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Essence of the River Spirit (Obojima: Tales from the Tall Grass): poured into a small pool of
 * water it makes a healing pool for 1 hour; a creature that soaks in it for at least 10 minutes
 * regains 4d4 + 4 Hit Points, until six creatures have benefited. Pouring is a self-enchantment
 * (see _ActiveConsumable) lasting the hour, whose rider Soak heals one creature per use, with six
 * uses, so creatures arriving later in the hour still have something to use.
 */
export default class EssenceOfTheRiverSpirit extends DDBEnricherData {

  static POUR = "Pour";

  static SOAK = "Soak";

  static EFFECT_ID = utils.namedIDStub("Essence of the River Spirit", { prefix: "eff" });

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      name: EssenceOfTheRiverSpirit.POUR,
      activationType: "action",
      duration: { value: "1", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(EssenceOfTheRiverSpirit.SOAK, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "minute",
        activationValue: 10,
        activationCondition: "A creature soaking in the healing pool for at least 10 minutes; the pool ends after six (use End River Spirit)",
        noConsumeTargets: false,
        addActivityConsume: true,
        targetType: "creature",
        targetCount: "1",
        data: {
          uses: limitedUses({ max: "6" }),
          range: activityRange({ units: "spec", value: "", special: "A creature in the pool" }),
          healing: DDBEnricherData.basicDamagePart({ number: 4, denomination: 4, bonus: "4", types: ["healing"] }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Healing Pool",
      drinkName: EssenceOfTheRiverSpirit.POUR,
      endName: "End River Spirit",
      effectId: EssenceOfTheRiverSpirit.EFFECT_ID,
      description: "For 1 hour a pool you poured the essence into heals a creature that soaks in it for at least 10 minutes by 4d4 + 4 Hit Points, until six creatures have benefited.",
      activityRiders: [itemActivityId(EssenceOfTheRiverSpirit.SOAK)],
    });
  }

}
