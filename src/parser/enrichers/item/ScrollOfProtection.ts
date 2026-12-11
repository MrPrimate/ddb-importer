import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, durationPatch, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Reading the scroll spends it and surrounds the reader with a 5-foot barrier that moves with them
 * for 5 minutes. The DC 15 Charisma roll belongs to a creature trying to overcome the barrier, so
 * it is a free follow-up (a check in 2014, a save in 2024). The creature type stays a DM choice.
 */
export default class ScrollOfProtection extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Read Scroll",
      // the 2014 parse also builds DDB's overcome check, which keeps its own shape
      primaryOnly: true,
      activationType: "action",
      addItemConsume: true,
      data: {
        duration: durationPatch({ units: "minute", value: "5", override: true }),
        range: rangePatch({ units: "self", value: null, override: true }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "1", contiguous: false, type: "radius", size: "5", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.is2014) return [];
    return [
      {
        init: { name: "Overcome Barrier", type: DDBEnricherData.ACTIVITY_TYPES.SAVE },
        build: {
          generateActivation: true,
          activationOverride: activityActivation({
            type: "action",
            condition: "A creature within 5 feet of the barrier",
          }),
          generateConsumption: false,
          generateSave: true,
          saveOverride: activitySave({ ability: ["cha"], dc: "15" }),
          generateTarget: true,
          targetOverride: targetPatch({ type: "creature", count: "1" }),
          noeffect: true,
        },
        overrides: {
          noConsumeTargets: true,
        },
      },
    ];
  }

  // reading spends the stack's quantity, and the item stays at quantity 0 so the follow-up stays
  override get override(): IDDBOverrideData {
    return { spendOwnQuantity: true };
  }

}
