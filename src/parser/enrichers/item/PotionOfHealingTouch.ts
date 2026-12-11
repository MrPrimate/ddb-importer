import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration, limitedUses, targetPatch, templatePatch, touchRange } from "../data/ActivityShapes";

/**
 * Potion of Healing Touch (Obojima: Tales from the Tall Grass): poured on your hands, for 1 hour or
 * until you use it you can touch a creature as a Bonus Action to have it regain 2d4 hit points. Pour on
 * Hands is a self-enchantment (see _ActiveConsumable) whose rider is Healing Touch, the heal, with one
 * use per pour; the parse healed a touched creature on pouring.
 */
export default class PotionOfHealingTouch extends DDBEnricherData {

  static POUR = "Pour on Hands";

  static TOUCH = "Healing Touch";

  static EFFECT_ID = utils.namedIDStub("Potion of Healing Touch", { prefix: "eff" });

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
      name: PotionOfHealingTouch.POUR,
      activationType: "bonus",
      duration: { value: "1", units: "hour" },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(PotionOfHealingTouch.TOUCH, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "bonus",
        activationCondition: "Touch a creature; this ends the potion (use End Healing Touch)",
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          // one touch per pour: each pour adds a fresh copy of this rider
          uses: limitedUses({ max: "1" }),
          range: touchRange(),
          target: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
            template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
            override: true,
          }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }, {
        generateHealing: true,
        healingPart: DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, types: ["healing"] }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Potion of Healing Touch",
      drinkName: PotionOfHealingTouch.POUR,
      endName: "End Healing Touch",
      effectId: PotionOfHealingTouch.EFFECT_ID,
      description: "Your hands glow blue. For 1 hour, or until you use it, you can touch a creature as a Bonus Action to have it regain 2d4 hit points.",
      activityRiders: [itemActivityId(PotionOfHealingTouch.TOUCH)],
    });
  }

}
