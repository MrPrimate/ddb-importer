import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * The cast sets the trap on a point (DDB dealt the damage at the cast). The first time a creature
 * moves 5 feet or more in the 10-foot Square, the slot-free Maw Erupts deals 2d10 Piercing (+1d10
 * per slot level above 2nd) to each creature in it, and the caster knocks one of them Prone (the
 * slot-free Knock Prone). The spell then ends, or can trigger once more from a 5th-level slot.
 */
export default class BlindAmbush extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        sort: 1,
        // the Square marks where the trap waits
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "A point on the ground",
          template: templatePatch({ type: "square", size: "10", units: "ft" }),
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
        name: "Maw Erupts",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The first time a creature moves 5 feet or more within the Square",
        }),
        target: targetPatch({
          type: "creature",
          choice: false,
          special: "Each creature in the Square",
          template: templatePatch({ type: "square", size: "10", units: "ft" }),
          override: true,
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, type: "piercing", scalingMode: "whole", scalingNumber: 1 })],
        },
        overrides: { data: { sort: 2 } },
      }),
      slotFreeActivity({
        name: "Knock Prone",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "One creature in the Square when the maw erupts",
        }),
        build: { generateDamage: false },
        overrides: { data: { sort: 3 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Blind Ambush: Prone",
        activityMatch: "Knock Prone",
        statuses: ["Prone"],
        options: { durationSeconds: null, expiry: null, description: "The eldritch maw knocks you Prone." },
      },
    ];
  }

}
