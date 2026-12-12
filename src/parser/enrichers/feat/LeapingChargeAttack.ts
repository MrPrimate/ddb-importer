import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, damagePatch } from "../data/ActivityShapes";

/**
 * Northlands Mounted Leap, the "Leaping Charge Attack" DDB action: once on each of your turns, a
 * melee hit after jumping from a moving mount adds 1d8 to the damage (the weapon's type) or knocks
 * a creature up to one size larger Prone.
 */
export default class LeapingChargeAttack extends DDBEnricherData {

  static TRIGGER = "Once on each of your turns, you hit with a melee attack after jumping from a moving mount";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      name: "Leaping Charge: Damage",
      activationType: "special",
      activationCondition: LeapingChargeAttack.TRIGGER,
      targetType: "creature",
      data: {
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: ["bludgeoning", "piercing", "slashing"] })] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Leaping Charge: Prone", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: `${LeapingChargeAttack.TRIGGER}: a target no more than one size larger than you`,
          }),
        },
        overrides: { targetType: "creature" },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Leaping Charge: Prone",
        activityMatch: "Leaping Charge: Prone",
        statuses: ["Prone"],
      },
    ];
  }

}
