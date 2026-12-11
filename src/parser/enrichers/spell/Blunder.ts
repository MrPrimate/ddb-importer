import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The reaction's Wisdom save lets the caster pick Fumble (a dropped object, text) or Prat Fall
 * (Prone, with its Disadvantage on the triggering attack). Prone is the caster's choice, so it is on
 * the slot-free Prat Fall rather than the save, which midi applies on every failure.
 */
export default class Blunder extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "The attacker", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Prat Fall",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The attacker failed the save and you choose Prat Fall rather than Fumble",
        }),
        build: { generateDamage: false },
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
        name: "Blunder: Prone",
        activityMatch: "Prat Fall",
        statuses: ["Prone"],
        options: { durationSeconds: null, expiry: null, description: "You take a prat fall and are Prone; the Disadvantage applies to the triggering attack." },
      },
    ];
  }

}
