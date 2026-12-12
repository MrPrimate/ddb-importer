import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { activityRange, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Prickleskin (Obojima: Tales from the Tall Grass): for 1 minute spines cover you, and while you have a
 * creature grappled you can deal it 1d4 Piercing damage as a Bonus Action. Drinking is a
 * self-enchantment (see _ActiveConsumable) whose riders are Spines (the Bonus Action) and Spines
 * (Grapple) (the free damage on a successful grapple), in place of the parse rolling it on drinking.
 */
export default class Prickleskin extends DDBEnricherData {

  static SPINES = "Spines";

  static GRAPPLE = "Spines (Grapple)";

  static EFFECT_ID = utils.namedIDStub("Prickleskin", { prefix: "eff" });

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
      duration: { value: "1", units: "minute" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  /** The 1d4 Piercing to a grappled creature, the same damage for both triggers. */
  static spines(name: string, activationType: TActivationCost, condition: string): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      activationType,
      activationCondition: condition,
      targetType: "creature",
      targetCount: "1",
      data: {
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["piercing"] })] }),
        range: activityRange({ units: "spec", value: "", special: "The creature you are grappling" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    });
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      Prickleskin.spines(Prickleskin.SPINES, "bonus", "As a Bonus Action while a creature remains grappled by you"),
      Prickleskin.spines(Prickleskin.GRAPPLE, "special", "When you successfully grapple a creature (no action needed)"),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Prickleskin",
      endName: "End Prickleskin",
      effectId: Prickleskin.EFFECT_ID,
      description: "For 1 minute spines cover your body. When you successfully grapple a creature, and as a Bonus Action while it remains grappled, you can deal it 1d4 Piercing damage.",
      activityRiders: [itemActivityId(Prickleskin.SPINES), itemActivityId(Prickleskin.GRAPPLE)],
    });
  }

}
