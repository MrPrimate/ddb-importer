import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, activityTarget, activityTemplate } from "../data/ActivityShapes";

/**
 * DDB rolls the burn's 1d10 fire with the line's 10d8 radiant, so a save halves both. The burn is
 * the start-of-turn damage of a creature that failed its save, until someone takes an action to
 * douse it, so it is a slot-free damage activity and the failed save applies an "On Fire" tracker.
 */
export default class BurningRadiance extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: activityTarget({
          type: "creature",
          template: activityTemplate({ type: "line", size: "60", width: "5" }),
          prompt: true,
        }),
      },
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 10, denomination: 8, type: "radiant", scalingMode: "none", scalingNumber: null }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Burning Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Start of a burning creature's turn, until someone takes an action to douse the fire",
        }),
        build: {
          generateDamage: true,
          noeffect: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, type: "fire", scalingMode: "none", scalingNumber: null }),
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
        name: "Burning Radiance: On Fire",
        activityMatch: "Cast",
        options: {
          description: "You take 1d10 fire damage at the start of each of your turns until someone takes an action to douse the fire.",
        },
      },
    ];
  }

}
