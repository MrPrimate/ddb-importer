import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { rangePatch } from "../data/ActivityShapes";

/**
 * DDB built the cast as the thrown attack. The cast covers the caster in foliage (a marker effect
 * for the hour); Hurl is the slot-free action ranged spell attack within 30 feet for 1d6 +
 * spellcasting modifier bludgeoning.
 */
export default class SproutFoliage extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      data: {
        range: SELF_RANGE,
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
        name: "Hurl",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: { type: "action", value: 1, condition: "While covered in foliage" },
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: rangePatch({ units: "ft", value: "30", override: true }),
          generateAttack: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, bonus: "@mod", type: "bludgeoning", scalingMode: "none", scalingNumber: null }),
          ],
        },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sprout Foliage",
        activityMatch: "Cast",
        options: {
          description: "Covered in leafy foliage: while prone and motionless you look like a bush, and a creature that hasn't seen you move or act must succeed on an Intelligence (Investigation) check against the spell save DC to tell otherwise. You can hurl a pinecone, berry or bud as an action (Hurl).",
        },
      },
    ];
  }

}
