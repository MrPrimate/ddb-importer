import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Valda's Spire Player Pack 2 Showman. Taunt is a Bonus Action against a creature within 15 feet
 * that can hear you: its next attack roll against anyone else before the end of its next turn has
 * Disadvantage, a Proficiency Bonus number of times per Long Rest. Built at feat level because
 * Northlands Combat Flyting has a DDB action of the same name. With AC5e the applied effect gives
 * Disadvantage once, on an attack whose target is not the taunter's token.
 */
export default class Showman extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
      name: "Taunt",
      activationType: "bonus",
      targetType: "creature",
      targetCount: 1,
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: "15", override: true }),
      },
    };
  }

  // a picked Expert Performer option makes this a choice feature, and choice builds skip the uses
  // the text gives (Proficiency Bonus per Long Rest), leaving Taunt nothing to spend
  override get override(): IDDBOverrideData {
    return {
      uses: this._getUsesWithSpent({ type: "feat", name: "Showman", max: "@prof", period: "lr" }),
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Taunted",
        activityMatch: "Taunt",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("once; opponentId !== effectOriginTokenId", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
        options: {
          // the target's own turn end (core turnEnd follows the combatant active when applied)
          durationSeconds: null,
          expiry: "targetEnd",
          description: "Disadvantage on the next attack roll against a creature other than the taunter, before the end of this creature's next turn.",
        },
      },
    ];
  }

}
