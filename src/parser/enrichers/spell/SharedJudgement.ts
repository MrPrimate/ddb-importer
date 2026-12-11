import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * DDB rolled the damage as the cast. Cast starts the concentration; Judgement is the slot-free
 * 5d6 Radiant damage (1d6 more per slot level above 4th) to a creature within 60 feet, once on each
 * of the caster's turns when they reduce an Undead to 0 Hit Points.
 */
export default class SharedJudgement extends DDBEnricherData {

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
        name: "Judgement",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Once on each of your turns, you reduce an Undead to 0 Hit Points",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "A creature you can see within 60 feet",
          template: templatePatch(),
          override: true,
        }),
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "60", override: true }),
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 5, denomination: 6, type: "radiant", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 2 } },
      }),
    ];
  }

}
