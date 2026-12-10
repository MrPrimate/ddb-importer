import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Ring of Anchoring (The Griffon's Saddlebag: Book One): attuned, you breathe underwater and forced
 * movement is 10 feet shorter (text). Curse: underwater you have Disadvantage on Strength and Dexterity
 * checks (Curse: Heavy Arm, a disabled toggle). Submerging forces a DC 20 Strength save (Curse:
 * Submerged, DDB's save): a failure leaves you at Speed 0 and dragged 30 feet down each turn (Arm
 * Immobile), a success halves your Speed with Disadvantage on attacks with that arm (Arm Sluggish), for
 * 1 minute, repeating if still underwater.
 */
export default class RingOfAnchoring extends DDBEnricherData {

  static CURSE = "Curse: Submerged";

  override get activity(): IDDBActivityData {
    return {
      name: RingOfAnchoring.CURSE,
      activationType: "special",
      activationCondition: "While cursed, you become submerged in a liquid, or are still underwater when the minute ends. Apply Arm Immobile on a failure, Arm Sluggish on a success; both end once you are no longer submerged",
      overrideActivation: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: {
        duration: activityDuration({ units: "minute", value: "1" }),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Ring of Anchoring: Arm Immobile",
        activityMatch: RingOfAnchoring.CURSE,
        changes: [helper.movementMultiplierChange(0)],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Your ringed arm is immobile: Speed 0, and you are dragged 30 feet downward at the start of each of your turns. Ends once you are no longer submerged.",
        },
      },
      {
        name: "Ring of Anchoring: Arm Sluggish",
        activityMatch: RingOfAnchoring.CURSE,
        changes: [helper.movementMultiplierChange(0.5)],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Your ringed arm moves sluggishly: your Speed is halved, and you have Disadvantage on attack rolls you make with that arm. Ends once you are no longer submerged.",
        },
      },
      {
        name: "Ring of Anchoring: Curse: Heavy Arm",
        changes: [
          helper.abilityCheckRollModeChange("str", helper.DISADVANTAGE),
          helper.abilityCheckRollModeChange("dex", helper.DISADVANTAGE),
        ],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While cursed and underwater, Disadvantage on Strength and Dexterity checks until you resurface. Enable this effect while underwater.",
        },
      },
    ];
  }

}
