import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, limitedUses } from "../data/ActivityShapes";

/**
 * The chant lasts 8 hours on the caster (a marker). Its benefit, used the first time an
 * Intelligence check fails, is the slot-free Use Benefit, with one use that a Short Rest restores:
 * the check succeeds if its DC is lower than the caster's spell save DC, otherwise it gains +2.
 */
export default class ChantOfThoth extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Use Benefit",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "You fail an Intelligence check while the chant lasts: succeed if the DC is lower than your spell save DC, otherwise +2 to the check",
        }),
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateUses: true,
          usesOverride: limitedUses({ max: "1", period: "sr" }),
        },
        overrides: { addActivityConsume: true, data: { sort: 2 } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Chant of Thoth",
        activityMatch: "Cast",
        options: {
          description: "The first time you fail an Intelligence check while the chant lasts, you succeed instead if the DC is lower than your spell save DC; otherwise you gain a +2 bonus to that check. Once you use this benefit, you can't use it again until you finish a Short Rest.",
        },
      },
    ];
  }

}
