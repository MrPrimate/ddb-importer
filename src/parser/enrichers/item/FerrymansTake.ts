import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, activityRange, specialDuration } from "../data/ActivityShapes";

/**
 * Ferryman's Take (The Griffon's Saddlebag: Book One): a Magic action lays the coins over the eyes of a
 * Humanoid that is dead, willing or Unconscious. Heads up, an Unconscious creature is Stable and a
 * conscious one enters a death-like state for 1 hour with Immunity to Psychic damage, once per 24 hours
 * (Heads). Tails up, a dead creature is under gentle repose, its body hidden from magical detection and
 * its soul beyond contact (Tails). A Magic action removes them (Remove the Coins).
 */
export default class FerrymansTake extends DDBEnricherData {

  static HEADS = "Heads";

  static TAILS = "Tails";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FerrymansTake.HEADS,
      activationType: "action",
      activationCondition: "Place the coins heads up over the eyes of a Humanoid that is dead, willing or Unconscious: an Unconscious creature is Stable; a conscious one enters a state indistinguishable from death. Once a living creature leaves the state, it can't enter it again for 24 hours",
      overrideActivation: true,
      noTemplate: true,
      data: {
        range: activityRange({ units: "touch", value: "" }),
        duration: activityDuration({ units: "hour", value: "1", special: "Or until the coins are removed" }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(FerrymansTake.TAILS, {
        activationType: "action",
        condition: "Place the coins tails up over the eyes of a dead Humanoid: it is under the effect of gentle repose, its body can't be detected by magical means and its soul can't be contacted",
        targetCreature: true,
        range: activityRange({ units: "touch", value: "" }),
        duration: specialDuration("Until the coins are removed"),
        effects: true,
      }),
      itemFeature("Remove the Coins", {
        activationType: "action",
        condition: "Remove one or both coins, ending the effect. Coins not facing the same way have no effect",
        targetCreature: true,
        range: activityRange({ units: "touch", value: "" }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Ferryman's Take: Heads",
        activityMatch: FerrymansTake.HEADS,
        changes: [DDBEnricherData.ChangeHelper.damageImmunityChange("psychic")],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: "In a state indistinguishable from death, with Immunity to Psychic damage, until the coins are removed. An Unconscious creature is Stable instead.",
        },
      },
      {
        name: "Ferryman's Take: Tails",
        activityMatch: FerrymansTake.TAILS,
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "Under the effect of gentle repose: the body can't be detected by magical means and the soul can't be contacted.",
        },
      },
    ];
  }

}
