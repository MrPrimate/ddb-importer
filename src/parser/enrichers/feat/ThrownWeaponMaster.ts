import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Thrown Weapon Master. DDB has no actions for the feat's two Bonus Actions, so
 * Multithrow and Quick Hands are description activities; the attacks come from the thrown weapons.
 * The ability increase comes from DDB and Returning stays description.
 */
export default class ThrownWeaponMaster extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Multithrow",
      activationType: "bonus",
      activationCondition: "After a ranged attack with a Simple Thrown weapon as part of the Attack action: two more such attacks",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          id: "ddbThrWMQuickHn1",
          name: "Quick Hands",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          activationOverride: {
            type: "bonus",
            value: 1,
            condition: "Retrieve and stow or wield every Simple Thrown weapon within 5 feet; needs a free hand",
          },
        },
        overrides: {
          targetType: "self",
          rangeSelf: true,
        },
      },
    ];
  }

}
