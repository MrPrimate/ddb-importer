import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemActivityId } from "./_ItemActivities";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Potion of Relentlessness (Grim Hollow Campaign Guide): drinking is a self-enchantment lasting 1
 * minute (see _ActiveConsumable) whose riders are Relentless, spending a Hit Point Die (no action)
 * when you are reduced to 0 Hit Points to set your Hit Points to 1 (a heal of 1, from 0). Reckoning,
 * the DC 15 Constitution save at the end against 1 Exhaustion level per Hit Die spent, is not a
 * rider, as dnd5e hides and removes riders once the enchantment ends; a failure is followed by
 * Reckoning: Exhaustion, raising the Exhaustion level once per Hit Die (consumption scaling).
 */
export default class PotionOfRelentlessness extends DDBEnricherData {

  static RELENTLESS = "Relentless";

  static RECKONING = "Reckoning";

  static RECKONING_EXHAUSTION = "Reckoning: Exhaustion";

  static EFFECT_ID = "ddbRelentlessEff";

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
      itemActivity(PotionOfRelentlessness.RELENTLESS, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        activationType: "special",
        activationCondition: "While the potion is active, when you are reduced to 0 Hit Points: expend a Hit Point Die (no action required) and set your Hit Points to 1",
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "hitDice", target: "smallest", value: "1", scaling: { mode: "", formula: "" } }],
        data: {
          healing: DDBEnricherData.basicDamagePart({ customFormula: "1", types: ["healing"] }),
          duration: instant,
        },
      }),
      itemActivity(PotionOfRelentlessness.RECKONING, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "special",
        activationCondition: "When the potion's effect ends after 1 minute: on a failure you gain 1 Exhaustion level for each Hit Die spent during its duration (use Reckoning: Exhaustion)",
        data: {
          save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
          duration: instant,
        },
      }),
      itemActivity(PotionOfRelentlessness.RECKONING_EXHAUSTION, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationType: "special",
        activationCondition: "You fail the Reckoning save: you gain 1 Exhaustion level for each Hit Die spent while the potion was active (scale the use to that number; skip it if you spent none)",
        noConsumeTargets: false,
        additionalConsumptionTargets: [{ type: "attribute", target: "attributes.exhaustion", value: "-1", scaling: { mode: "amount", formula: "-1" } }],
        addConsumptionScalingMax: "6",
        data: { duration: instant },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      ...activeConsumableEffects({
        name: "Potion of Relentlessness",
        endName: "End Relentlessness",
        effectId: PotionOfRelentlessness.EFFECT_ID,
        description: "For 1 minute, when you are reduced to 0 Hit Points you can expend a Hit Point Die (no action required) and set your Hit Points to 1. When it ends, make the Reckoning save.",
        activityRiders: [itemActivityId(PotionOfRelentlessness.RELENTLESS)],
      }),
    ];
  }

}
