import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Timeshifter's Mantle (The Griffon's Saddlebag: Book One): once per dawn (DDB's use), when a Large or
 * smaller creature hits you with a melee attack, a Reaction warps time after the damage: you move up to
 * half your Speed without provoking Opportunity Attacks, and the attacker's Speed is 0 until the start of
 * its next turn (Warp Time, DDB's reaction aimed at the attacker, with the Speed as its effect).
 */
export default class TimeshiftersMantle extends DDBEnricherData {

  static WARP = "Warp Time";

  override get activity(): IDDBActivityData {
    return {
      name: TimeshiftersMantle.WARP,
      activationType: "reaction",
      activationCondition: "A Large or smaller creature hits you with a melee attack: after taking the damage, move up to half your Speed without provoking Opportunity Attacks",
      overrideActivation: true,
      targetType: "creature",
      overrideTarget: true,
      data: {
        range: { value: null, units: "spec", special: "The attacker", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Timeshifter's Mantle: Time Warped",
      activityMatch: TimeshiftersMantle.WARP,
      changes: [DDBEnricherData.ChangeHelper.movementMultiplierChange("0")],
      options: {
        transfer: false,
        expiry: "targetStart",
        description: "Speed 0 until the start of your next turn.",
      },
    }];
  }

}
