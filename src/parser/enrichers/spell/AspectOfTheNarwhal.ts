import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch } from "../data/ActivityShapes";

/**
 * The willing target's Speed becomes 5 feet and it gains a 50-foot Swim Speed. Its Cold Resistance
 * only applies while submerged, so it is text. The gore attack is the target's own (2d6 plus its
 * Strength modifier, a Bonus Action after moving 15 feet straight at an enemy); the slot-free Gore
 * Damage rolls the dice, and the card says to add the creature's Strength modifier, since an
 * activity on the caster's spell cannot read another creature's.
 */
export default class AspectOfTheNarwhal extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        target: targetPatch({ type: "willing", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Gore Damage",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "The target's gore attack hits: add its Strength modifier",
        }),
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, type: "piercing", scalingMode: "none", scalingNumber: null })],
        },
        overrides: { allowCritical: true, data: { sort: 2 } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Aspect of the Narwhal",
        activityMatch: "Cast",
        options: {
          description: "You have flippers and a tusk: your Speed is 5 feet, you have a Swim Speed of 50 feet, and you have Resistance to Cold damage while submerged in water. As a Bonus Action on a turn in which you moved at least 15 feet straight toward an enemy, you can make a gore attack that deals 2d6 plus your Strength modifier Piercing damage.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("5", 50, "system.attributes.movement.speeds.walk"),
          DDBEnricherData.ChangeHelper.upgradeChange("50", 20, "system.attributes.movement.speeds.swim"),
        ],
      },
    ];
  }

}
