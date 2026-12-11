import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { activityDuration, feetRange, specialDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Hushed Ring (The Griffon's Saddlebag: Book Two): only creatures you choose can speak to you
 * telepathically. Once per dusk an action creates an aura of silence for up to 1 minute
 * (concentration), affecting other creatures within 10 feet: a utility spending the ring's use.
 * Each time one tries to speak or cast a verbal spell in it, it makes a DC 13 Wisdom save (DDB's
 * save, made the per-creature trigger) or can't speak or use verbal components until the start of
 * its next turn, the attempt wasted.
 */
export default class HushedRing extends DDBEnricherData {

  static SAVE = "Hushed Save";

  override get activity(): IDDBActivityData {
    return {
      name: HushedRing.SAVE,
      activationType: "special",
      activationCondition: "When a creature in the aura attempts to speak or to utter a spell's verbal components: on a failure the attempt, and the action, bonus action or reaction it used, is wasted",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: feetRange("10"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: specialDuration("Until the start of its next turn"),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Hushed Aura", {
        activationType: "action",
        condition: "Speak the command word: an aura of silence affects creatures other than you within 10 feet of you while you concentrate, up to 1 minute",
        charges: "1",
        duration: activityDuration({ units: "minute", value: "1", concentration: true }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Hushed",
        activityMatch: HushedRing.SAVE,
        statuses: ["Silenced"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "targetStart",
          description: "Unable to speak or to produce the verbal components of a spell until the start of your next turn.",
        },
      },
    ];
  }

}
