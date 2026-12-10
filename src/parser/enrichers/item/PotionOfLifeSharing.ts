import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Potion of Life Sharing (Grim Hollow Campaign Guide): drinking is a self-enchantment lasting 1
 * minute (see _ActiveConsumable) whose riders are Share Life, a Bonus Action restoring 4d6 Hit
 * Points to a creature within 30 feet, and Life Toll, the equal Necrotic damage you take (the amount
 * healed is entered as the situational bonus). It can't be reduced or prevented: while the potion is
 * active, this item's damage ignores Necrotic Resistance and Immunity (dnd5e 6.1 damage rules).
 * Spent Vigor, the Exhaustion level gained when it ends, is not a rider, as dnd5e hides and removes
 * riders once the enchantment ends; it raises the Exhaustion level directly.
 */
export default class PotionOfLifeSharing extends DDBEnricherData {

  static SHARE = "Share Life";

  static TOLL = "Life Toll";

  static SPENT = "Spent Vigor";

  static EFFECT_ID = "ddbLifeSharingEf";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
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

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant: I5eActivityDuration = instantDuration();
    return [
      itemActivity(PotionOfLifeSharing.SHARE, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "bonus",
        activationCondition: "While the potion is active: choose a creature within 30 feet that you can see or hear, then take the Life Toll",
        rangeType: "ft",
        rangeValue: 30,
        overrideRange: true,
        targetType: "creature",
        targetCount: "1",
        overrideTarget: true,
        data: {
          healing: DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["healing"] }),
          duration: instant,
        },
      }),
      itemActivity(PotionOfLifeSharing.TOLL, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        activationType: "special",
        activationCondition: "After Share Life: you take Necrotic damage equal to the Hit Points healed (enter them as the situational bonus); it can't be reduced or prevented in any way, so apply the full amount if anything else would reduce it",
        data: {
          damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["necrotic"] })] },
          duration: instant,
        },
      }),
      itemActivity(PotionOfLifeSharing.SPENT, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "When the potion's effect ends after 1 minute: you gain 1 Exhaustion level",
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "attribute", target: "attributes.exhaustion", value: "-1", scaling: { mode: "", formula: "" } }],
        data: { duration: instant },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      ...activeConsumableEffects({
        name: "Potion of Life Sharing",
        endName: "End Life Sharing",
        effectId: PotionOfLifeSharing.EFFECT_ID,
        description: "For 1 minute you can take a Bonus Action to restore 4d6 Hit Points to a creature within 30 feet, taking an equal amount of Necrotic damage that can't be reduced or prevented. When the effect ends you gain 1 Exhaustion level.",
        activityRiders: [PotionOfLifeSharing.SHARE, PotionOfLifeSharing.TOLL].map((name) => itemActivityId(name)),
        riderEffect: {
          changes: [
            ...helper.ignoreResistanceChanges("necrotic", { conditions: this.selfIdentifierFilter }),
            ...helper.ignoreImmunityChanges("necrotic", { conditions: this.selfIdentifierFilter }),
          ],
        },
      }),
    ];
  }

}
