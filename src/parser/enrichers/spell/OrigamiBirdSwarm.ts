import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, damagePatch } from "../data/ActivityShapes";

/**
 * There is no attack roll. A target within 30 feet takes 8d6 slashing (+2d6 per slot level above
 * 5th) at once. A farther target is reached later by the travelling swarm, which deals 1d6 per bird
 * left (8, two more per slot level above 5th, one fewer for each hit on the swarm): Swarm Arrives,
 * slot-free, rolls the full swarm and the dice for lost birds are dropped by hand.
 */
export default class OrigamiBirdSwarm extends DDBEnricherData {

  static swarmDamage(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, type: "slashing", scalingMode: "whole", scalingNumber: 2 });
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Swarm (Within 30 Feet)",
      data: {
        damage: damagePatch({ parts: [OrigamiBirdSwarm.swarmDamage()] }),
      },
    };
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Swarm Arrives",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The start of your turn when the swarm reaches a farther target; 1d6 per bird left",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [OrigamiBirdSwarm.swarmDamage()],
        },
      }),
    ];
  }

}
