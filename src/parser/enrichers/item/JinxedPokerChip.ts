import DDBEnricherData from "../data/DDBEnricherData";
import { escalatingCurseSave, itemFeature, itemUses } from "./_ItemActivities";
import { activityRoll, instantDuration } from "../data/ActivityShapes";

/**
 * Jinxed Poker Chip (The Crooked Moon Part One).
 *
 * - Jinxed Luck: a Reaction to a failed D20 Test rolling a d6 (4 to 6 succeeds), then a d20 roll of
 *   its own: on a 1 to 5 the chip's use is spent, regained at dusk (by hand, as the d20 decides).
 * - Sense Cheating is described.
 * - Cursed Coin: on rolling Initiative a Charisma save whose DC starts at 0 and rises by 1 with
 *   each Jinxed Luck (mark a use of the save spent each time), cursed until a Short or Long Rest
 *   with -1d6 on D20 Tests. DDB's save sat on the reaction and spent the chip's use.
 */
export default class JinxedPokerChip extends DDBEnricherData {

  static CURSE = "Cursed Coin";

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Jinxed Luck",
      activationType: "reaction",
      activationCondition: "You fail a D20 Test: flip the chip, and on a 4-6 you succeed instead. Then roll Jinxed Luck: Aftermath. Mark a use of Cursed Coin spent",
      overrideActivation: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      noeffect: true,
      data: {
        roll: activityRoll({ formula: "1d6", name: "Flip the Chip" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Jinxed Luck: Aftermath", {
        condition: "After using Jinxed Luck: on a 1-5, mark the chip's use spent; Jinxed Luck can't be used again until the next dusk",
        roll: activityRoll({ formula: "1d20", name: "Jinxed Luck: Aftermath" }),
      }),
      escalatingCurseSave(JinxedPokerChip.CURSE, {
        ability: "cha",
        step: 1,
        condition: "You roll Initiative while holding the chip",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: JinxedPokerChip.CURSE,
        activityMatch: JinxedPokerChip.CURSE,
        statuses: ["Cursed"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "shortRest",
          description: "Cursed until you finish a Short or Long Rest: subtract 1d6 from D20 Tests.",
        },
        changes: [DDBEnricherData.ChangeHelper.ruleBonusChange("d20", "-1d6")],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    // DDB has no limited use: without one here a character import drops the text pool, which only
    // the Aftermath roll spends (by hand)
    return { ...itemUses(this, "1", [{ period: "dusk", type: "recoverAll" }]), retainActivityUseSpent: true };
  }

}
