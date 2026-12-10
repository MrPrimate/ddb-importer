import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemHeal, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Photosynthetic Skin (Obojima: Tales from the Tall Grass): for 24 hours, while the sun is out you
 * regain 1 hit point at the start of every hour. Drinking is a self-enchantment (see _ActiveConsumable)
 * whose rider is Sunlit Hour, the 1-hit-point heal, usable each hour while it lasts.
 */
export default class PhotosyntheticSkin extends DDBEnricherData {

  static HEAL = "Sunlit Hour";

  static EFFECT_ID = utils.namedIDStub("Photosynthetic Skin", { prefix: "eff" });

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
      activationType: "bonus",
      duration: { value: "24", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal(PhotosyntheticSkin.HEAL, DDBEnricherData.basicDamagePart({ bonus: "1", types: ["healing"] }), {
        selfTarget: true,
        condition: "At the start of every hour while the sun is out",
        data: { duration: instantDuration() } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Photosynthetic Skin",
      endName: "End Photosynthetic Skin",
      effectId: PhotosyntheticSkin.EFFECT_ID,
      description: "For 24 hours, while the sun is out you regain 1 hit point at the start of every hour.",
      activityRiders: [itemActivityId(PhotosyntheticSkin.HEAL)],
    });
  }

}
