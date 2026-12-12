import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Bigby Presents: Glory of the Giants Fury of the Frost Giant. Cold resistance is DDB's modifier.
 * Frigid Retaliation is DDB's reaction save, routed here by name: its cold damage is 1d8 + your
 * Proficiency Bonus (DDB's action leaves the bonus out), and a failed save reduces the creature's
 * speed to 0 until the end of its next turn. The reaction lands on the attacker's turn, which
 * `targetEnd` skips. The effect is built on DDB's action, which merges into the feat with its own
 * activity's effect links.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class FuryOfTheFrostGiant extends Generic {

  static FRIGID_RETALIATION = "Fury of the Frost Giant: Frigid Retaliation";

  get isRetaliation(): boolean {
    return this.name === FuryOfTheFrostGiant.FRIGID_RETALIATION;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isRetaliation) return null;
    return {
      name: FuryOfTheFrostGiant.FRIGID_RETALIATION,
      activationType: "reaction",
      activationCondition: "A creature you can see within 30 feet hits you with an attack roll and deals damage",
      data: {
        damage: damagePatch({
          onSave: "none",
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "@prof", types: ["cold"] })],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isRetaliation) return [];
    return [
      {
        name: "Frigid Retaliation: Speed 0",
        activityMatch: FuryOfTheFrostGiant.FRIGID_RETALIATION,
        options: {
          expiry: "targetEnd",
          description: "Speed is reduced to 0 until the end of its next turn.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.movementMultiplierChange("0", 100),
        ],
      },
    ];
  }

}
