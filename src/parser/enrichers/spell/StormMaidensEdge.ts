import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * The cast imbues a weapon for the minute (DDB made it a spell attack). Each hit deals the
 * slot-free Extra Lightning Damage, 2d8 plus 1d8 for every two slot levels above 3rd (so 3d8 from
 * 5th), and the creature hit makes the slot-free Storm Save: pushed 10 feet on a failure, and
 * Prone (Failed by 5 or More) when it fails by 5 or more, which no system can tell.
 */
export default class StormMaidensEdge extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "A weapon you touch",
          override: true,
        }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Extra Lightning Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({ type: "special", value: 1, condition: "The imbued weapon hits" }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "(2 + floor((@item.level - 3) / 2))d8", type: "lightning", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { allowCritical: true, data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Storm Save",
        type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "A creature hit by the weapon; a failure pushes it 10 feet",
        }),
        build: {
          noeffect: true,
          generateSave: true,
          saveOverride: activitySave({ ability: ["str"], calculation: "spellcasting" }),
          generateDamage: false,
        },
        overrides: { data: { sort: 3 } },
      }),
      slotFreeActivity({
        name: "Failed by 5 or More",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The creature failed the Storm Save by 5 or more",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 4 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Storm Maiden's Edge: Prone",
        activityMatch: "Failed by 5 or More",
        statuses: ["Prone"],
        options: { durationSeconds: null, expiry: null, description: "You are knocked Prone." },
      },
    ];
  }

}
