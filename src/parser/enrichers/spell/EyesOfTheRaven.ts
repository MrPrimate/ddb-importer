import DDBEnricherData from "../data/DDBEnricherData";
import { SELF_RANGE, SELF_TARGET, slotFreeActivity } from "./_SlotFreeActivity";
import { actionActivation } from "../data/ActivityShapes";

/**
 * The caster has Advantage on Intelligence checks and saves while the spell lasts. As a Magic
 * action, the slot-free Truesight gives 30 feet of Truesight until the start of the caster's next
 * turn, and then the spell ends (by hand).
 */
export default class EyesOfTheRaven extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Truesight",
        type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        activation: actionActivation("Magic action; the spell ends at the start of your next turn"),
        target: SELF_TARGET,
        build: { generateDamage: false, generateRange: true, rangeOverride: SELF_RANGE },
        overrides: { data: { sort: 2, flags: { ddbimporter: { joinConcentration: true } } } },
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Eyes of the Raven: Raven's Insight",
        activityMatch: "Cast",
        options: {
          // the spell's duration, not the Truesight's turn edge in the text
          expiry: null,
          description: "You have Advantage on Intelligence checks and Intelligence saving throws. As a Magic action you can gain Truesight out to 30 feet until the start of your next turn, which then ends the spell.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.advantageAbilityCheckChange("int"),
          DDBEnricherData.ChangeHelper.advantageAbilitySaveChange("int"),
        ],
      },
      {
        name: "Eyes of the Raven: Truesight",
        activityMatch: "Truesight",
        options: {
          expiry: "sourceStart",
          description: "You have Truesight out to 30 feet until the start of your next turn; then the spell ends.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.upgradeChange("30", 20, "system.attributes.senses.ranges.truesight"),
          ...DDBEnricherData.ChangeHelper.detectionModeChanges("seeAll", 30),
        ],
      },
    ];
  }

}
