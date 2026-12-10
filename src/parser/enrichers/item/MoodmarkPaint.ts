import DDBEnricherData from "../data/DDBEnricherData";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Moodmark Paint (Guildmasters' Guide to Ravnica): a jar of paint for one creature, dabbed on the
 * face over 1 minute; for the next 8 hours a creature that sees the marks and succeeds on a DC 10
 * Wisdom (Insight) check (with Advantage for a dark elf) reads your mood and its main cause. The
 * parse aimed the paint at another creature and read the minute of painting as an action; it
 * marks the user, who carries the 8 hour marker.
 */
export default class MoodmarkPaint extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Apply Moodmarks",
      activationType: "minute",
      activationValue: 1,
      overrideActivation: true,
      rangeSelf: true,
      noeffect: false,
      data: {
        target: { override: true, affects: { type: "self", count: "", choice: false, special: "" }, template: {} },
        duration: activityDuration({ units: "hour", value: "8" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Moodmarks",
      options: {
        transfer: false,
        durationSeconds: 28800,
        expiry: null,
        description: "A creature that can see you and succeeds on a DC 10 Wisdom (Insight) check can discern your mood and its main source (a dark elf has Advantage).",
      },
    }];
  }

}
