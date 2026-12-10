import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * The 2024 Protection Fighting Style feat. Interposing your Shield imposes Disadvantage on the
 * triggering attack and every other attack against the protected creature until the start of your
 * next turn, as the official item's "Protected" effect. Only DAE/midi-qol and AC5e can change other
 * creatures' attack rolls; without them the effect only marks the creature. AC5e also drops the
 * Disadvantage once the protector is more than 5 feet away; midi-qol's grants flag cannot test that.
 */
export default class Protection extends DDBEnricherData {

  static PROTECT = "Protect";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's parsed Protection utility had before this enricher, kept for re-imports
      id: "utilityProtefNe0",
      name: Protection.PROTECT,
      activationType: "reaction",
      activationCondition: "A creature you can see attacks a target other than you within 5 feet of you, while you hold a Shield",
      targetType: "creature",
      data: {
        range: rangePatch({ units: "ft", value: "5" }),
        duration: durationPatch({ units: "inst" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Protected",
        activityMatch: Protection.PROTECT,
        options: {
          expiry: "sourceStart",
          description: "Attack rolls against this creature have Disadvantage until the start of the protector's next turn, while the protector remains within 5 feet of it. With midi-qol the distance is not checked.",
        },
        midiChanges: [
          DDBEnricherData.ChangeHelper.unsignedAddChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all"),
        ],
        ac5eChanges: [
          // a grants flag is read on attacks against the holder (`opponentId`); the protector placed it
          DDBEnricherData.ChangeHelper.ac5eChange("checkDistance(opponentId, effectOriginTokenId) <= 5", 20, "flags.automated-conditions-5e.grants.attack.disadvantage"),
        ],
      },
    ];
  }

}
