import DDBEnricherData from "../data/DDBEnricherData";
import { upsetStomachEffect, upsetStomachSave } from "./_Sugarbomb";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Frefil's Tiny Tasty Tongue Twisty Sugarbombs (The Griffon's Saddlebag: Book One): a Magic action
 * starts you chewing one of 12 gumballs: for 5 minutes you understand the literal meaning of any
 * language you hear or see signed, and you speak with your listener's accent (Chew a Gumball). Eating
 * one under another sugarbomb risks Upset Stomach.
 */
export default class FrefilsTinyTastyTongueTwistySugarbombs extends DDBEnricherData {

  static CHEW = "Chew a Gumball";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FrefilsTinyTastyTongueTwistySugarbombs.CHEW,
      activationType: "action",
      activationCondition: "Start chewing a gumball to release its magic",
      overrideActivation: true,
      noConsumeTargets: true,
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      overrideTarget: true,
      data: { duration: activityDuration({ units: "minute", value: "5" }) } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [upsetStomachSave()];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Tongue Twisty: Understanding",
        activityMatch: FrefilsTinyTastyTongueTwistySugarbombs.CHEW,
        options: {
          transfer: false,
          durationSeconds: 300,
          description: "You understand the literal meaning of any language you hear or see signed, and speak with the accent of the creature you listen to.",
        },
      },
      upsetStomachEffect("Tongue Twisty"),
    ];
  }

}
