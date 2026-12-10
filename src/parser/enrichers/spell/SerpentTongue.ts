import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { rangePatch } from "../data/ActivityShapes";

/**
 * DDB rolled the bite as the cast. Cast transforms the tongue for the minute; Bite is the slot-free
 * Bonus Action melee spell attack within 10 feet, 1d12 Piercing (1d12 more per slot level above
 * 3rd), Poisoning the target while the spell lasts.
 */
export default class SerpentTongue extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: SELF_TARGET,
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Bite",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: { type: "bonus", value: 1, condition: "While the spell lasts" },
        build: {
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "10", override: true }),
          generateAttack: true,
          attackData: { type: "melee", classification: "spell" },
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 12, type: "piercing", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Serpent Tongue: Poisoned",
        statuses: ["Poisoned"],
        activityMatch: "Bite",
        options: {
          // dnd5e ties a follow-up's effect to the cast only through concentration, which this spell
          // lacks, so the condition is capped at the spell's minute and ends with it by hand
          durationSeconds: 60,
          description: "You are Poisoned until the spell ends.",
        },
      },
    ];
  }

}
