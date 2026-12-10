import DDBEnricherData from "../data/DDBEnricherData";
import { escalatingCurseSave, itemFeature } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Revelry Suit (The Crooked Moon Part One), medium armor whose +2 to AC is its magical bonus here
 * (DDB's record has none).
 *
 * - Dancing Dodge: turning a failed Dexterity save into a success while your Speed isn't 0 spends
 *   the suit's use, regained at dusk.
 * - Wild Steps: a Bonus Action move up to your Speed without provoking Opportunity Attacks.
 * - Dancing Curse: on rolling Initiative a Wisdom save whose DC starts at 0 and rises by 2 when you
 *   use either property, at most once per Long Rest (mark a use of the save spent each time);
 *   failing it Incapacitates you with Speed 0 until the start of your next turn. DDB's save sat on
 *   the suit's use.
 */
export default class RevelrySuit extends DDBEnricherData {

  static CURSE = "Dancing Curse";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Dancing Dodge",
      activationType: "special",
      activationCondition: "You fail a Dexterity saving throw while your Speed isn't 0: succeed instead",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noeffect: true,
      data: {
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Wild Steps", {
        activationType: "bonus",
        condition: "Move up to your Speed without provoking Opportunity Attacks",
      }),
      escalatingCurseSave(RevelrySuit.CURSE, {
        ability: "wis",
        step: 2,
        condition: "You roll Initiative while wearing the suit",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Dancing Curse: Folk Dance",
        activityMatch: RevelrySuit.CURSE,
        statuses: ["Incapacitated"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Incapacitated with a Speed of 0 until the start of your next turn as you perform a folk dance.",
        },
        changes: DDBEnricherData.ChangeHelper.speedCapChanges(0),
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      data: { system: { armor: { magicalBonus: 2 } } },
    };
  }

}
