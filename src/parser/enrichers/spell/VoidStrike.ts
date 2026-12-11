import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation } from "../data/ActivityShapes";

/**
 * The cast is DDB's attack; a hit frightens until the start of the caster's next turn (DDB's
 * Frightened lasted the minute). Each later turn's bolt is a slot-free action attack with the same
 * damage, scaling from the slot picked at use. Advantage against a target in dim light or darkness
 * is chosen on the roll.
 */
export default class VoidStrike extends DDBEnricherData {

  static boltDamage(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, type: "necrotic", scalingMode: "whole", scalingNumber: 1 });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      removeDamageParts: true,
      damageParts: [VoidStrike.boltDamage()],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Repeat Bolt",
        type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
        activation: actionActivation("On each of your later turns while the spell lasts"),
        build: {
          generateAttack: true,
          generateDamage: true,
          generateRange: true,
          damageParts: [VoidStrike.boltDamage()],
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
        name: "Void Strike: Frightened",
        activitiesMatch: ["Cast", "Repeat Bolt"],
        statuses: ["Frightened"],
        options: {
          expiry: "sourceStart",
          description: "Frightened of the caster until the start of their next turn.",
        },
      },
    ];
  }

}
