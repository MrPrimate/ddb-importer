import DDBEnricherData from "../data/DDBEnricherData";
import { activityRoll, damagePatch, descriptionPatch, reactionActivation } from "../data/ActivityShapes";

/**
 * A reaction to an attack about to hit, cast in one of two modes. Accelerate adds 2d6 damage of the
 * triggering attack's type (every type is offered, since it is not known in advance). Decelerate
 * reduces the damage by 2d6, a roll the table subtracts. Both grow by 1d6 per slot level above 1st.
 */
export default class AccelerateDecelerate extends DDBEnricherData {

  static TARGET: I5eActivityTarget = {
    override: true,
    affects: { count: "1", type: "creature", choice: false, special: "The creature the triggering attack strikes" },
    template: {},
  };

  override get activity(): IDDBActivityData {
    return {
      name: "Accelerate",
      allowCritical: true,
      data: {
        sort: 1,
        target: AccelerateDecelerate.TARGET,
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 6,
              types: DDBEnricherData.allDamageTypes(),
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Decelerate", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          activationOverride: reactionActivation("An attack is about to strike a creature within range"),
          generateTarget: true,
          targetOverride: AccelerateDecelerate.TARGET,
          generateRoll: true,
          rollOverride: activityRoll({ formula: "(2 + @scaling.increase)d6", name: "Damage Reduced" }),
        },
        overrides: {
          data: {
            sort: 2,
            description: descriptionPatch({ chatFlavor: "Reduce the damage the target takes from the attack by this amount, to a minimum of 0." }),
          },
        },
      },
    ];
  }

}
