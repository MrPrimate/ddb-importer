import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Northlands Bloody Resolve. Inner Fire: taking damage gives +1 to saving throws until the end of
 * your next turn; while Bloodied, +2 to saves and +1 to attack and damage rolls instead. Two
 * trigger activities, one per tier. The Bloodied tier applies the base effect plus a top-up (+1
 * save, +1 attack and damage), so using either again refreshes rather than stacks past +2.
 */
export default class BloodyResolve extends DDBEnricherData {

  static ATTACK_TYPES = ["mwak", "rwak", "msak", "rsak"];

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Inner Fire",
      activationType: "special",
      activationCondition: "You take damage",
      targetType: "self",
      rangeSelf: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Inner Fire: Bloodied", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateTarget: true,
          generateActivation: true,
          activationOverride: activityActivation({
            type: "special",
            value: 1,
            condition: "You take damage while Bloodied",
          }),
        },
        overrides: { targetType: "self", rangeSelf: true },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Inner Fire",
        activitiesMatch: ["Inner Fire", "Inner Fire: Bloodied"],
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.rolls.ability.save.bonus")],
        options: { expiry: "sourceEnd", description: "+1 to saving throws until the end of your next turn." },
      },
      {
        name: "Inner Fire: Bloodied",
        activityMatch: "Inner Fire: Bloodied",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "system.rolls.ability.save.bonus"),
          ...BloodyResolve.ATTACK_TYPES.flatMap((type) => [
            DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, `system.rolls.attack.${type}.bonus`),
            DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, `system.rolls.damage.${type}.bonus`),
          ]),
        ],
        options: { expiry: "sourceEnd", description: "While Bloodied, a further +1 to saving throws (with Inner Fire, +2) and +1 to attack and damage rolls until the end of your next turn." },
      },
    ];
  }

}
