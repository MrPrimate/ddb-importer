import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { activityRoll } from "../data/ActivityShapes";

/**
 * The caster's effect gives immunity to Prone while not Incapacitated and Advantage on Dexterity
 * checks and saves. The doubled jump distance has no key and stays in the text. The reaction to a
 * fall is the slot-free Fall Reaction, which rolls the damage it removes: five times the caster's
 * level.
 */
export default class FelineGrace extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetType: "self",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Fall Reaction",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: { type: "reaction", value: 1, condition: "You fall while the spell lasts" },
        target: SELF_TARGET,
        build: {
          noeffect: true,
          generateRange: true,
          rangeOverride: SELF_RANGE,
        },
        overrides: {
          data: {
            sort: 2,
            roll: activityRoll({ formula: "5 * @details.level", name: "Fall Damage Reduced" }),
          },
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const proneImmunity = DDBEnricherData.ChangeHelper.conditionImmunityChange("prone");
    proneImmunity.conditions = DDBEnricherData.ChangeHelper.conditions(DDBEnricherData.ChangeHelper.notStatusFilter("incapacitated"));
    return [
      {
        name: "Feline Grace",
        activityMatch: "Cast",
        changes: [
          proneImmunity,
          DDBEnricherData.ChangeHelper.advantageAbilityCheckChange("dex"),
          DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("dex"),
        ],
        options: {
          description: "You are immune to the Prone condition while you don't have the Incapacitated condition. You can take a Reaction when you fall to reduce the damage you take from the fall by five times your level. You have Advantage on Dexterity checks and saving throws, and your jump distance is doubled.",
        },
      },
    ];
  }

}
