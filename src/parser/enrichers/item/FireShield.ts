import DDBEnricherData from "../data/DDBEnricherData";
import utils from "../../../lib/Utils";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Fire Shield (Obojima: Tales from the Tall Grass): within 24 hours, the next time you would take
 * fire damage you take none and regain Hit Points equal to half of it, which ends the potion.
 * Drinking is a self-enchantment (see _ActiveConsumable): its rider effect gives fire immunity, so
 * the damage applies as 0, and its rider Absorb Fire heals the amount entered as its situational
 * bonus, as a heal can't read the damage taken. Ending the potion removes the immunity.
 */
export default class FireShield extends DDBEnricherData {

  static ABSORB = "Absorb Fire";

  static EFFECT_ID = utils.namedIDStub("Fire Shield", { prefix: "eff" });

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
      itemActivity(FireShield.ABSORB, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "special",
        activationCondition: "The next time you would take fire damage: take none and enter half of it as the situational bonus; the potion then ends (use End Fire Shield)",
        noConsumeTargets: false,
        addActivityConsume: true,
        data: {
          uses: limitedUses({ max: "1" }),
          healing: DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }),
          duration: instantDuration(),
        } as Partial<I5eActivity>,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return activeConsumableEffects({
      name: "Fire Shield",
      endName: "End Fire Shield",
      effectId: FireShield.EFFECT_ID,
      description: "Within 24 hours, the next time you would take fire damage, you take no damage and instead regain Hit Points equal to half the damage you would have taken, which ends the potion. While it lasts you are immune to fire damage, so use End Fire Shield after that fire damage.",
      activityRiders: [itemActivityId(FireShield.ABSORB)],
      riderEffect: {
        changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("fire")],
      },
    });
  }

}
