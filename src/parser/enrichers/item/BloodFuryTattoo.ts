import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Blood Fury Tattoo (Tasha's Cauldron of Everything): 10 charges regained at dawn. On a weapon hit a
 * charge deals an extra 4d6 necrotic damage and heals you by the damage dealt; when a creature you
 * can see damages you, a charge and your reaction make a melee attack against it with Advantage.
 * As the official copy: the on-hit damage and the reaction, each spending a charge.
 */
export default class BloodFuryTattoo extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      name: "Bloodthirsty Strike",
      addItemConsume: true,
      allowCritical: true,
      activationType: "special",
      activationCondition: "When you hit a creature with a weapon attack: you regain hit points equal to the necrotic damage dealt",
      targetType: "creature",
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Reactive Strike",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateTarget: true,
          generateRange: true,
          generateActivation: true,
          activationOverride: {
            type: "reaction",
            value: 1,
            condition: "When a creature you can see damages you: make a melee attack against it with Advantage",
          },
          rangeOverride: rangePatch({ units: "self" }),
          targetOverride: targetPatch({ type: "self", count: "", choice: false, template: { type: "" } }),
        },
        overrides: {
          addItemConsume: true,
          noTemplate: true,
          data: {
            duration: instantDuration(),
          },
        },
      },
    ];
  }

}
