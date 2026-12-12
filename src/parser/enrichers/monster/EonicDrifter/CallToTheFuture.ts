import DDBEnricherData from "../../data/DDBEnricherData";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { feetRange, selfRange, selfTarget, specialActivation, targetPatch } from "../../data/ActivityShapes";

/**
 * Call to the Future: the bonus action calls the drifter's future self, which has no stat block of
 * its own (AC 13, 30 hit points, its resistances and its Time-Warping Staff attacks are by hand).
 * The Wisdom save against Stunned is the drifter's own, made when the future self is destroyed, so
 * it is a separate special activation spending nothing.
 */
export default class CallToTheFuture extends _MonsterFeatureSupport {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Call to the Future",
      noTemplate: true,
      data: {
        range: feetRange(30),
        target: targetPatch({ override: true, type: "space", count: "1", special: "An unoccupied space the drifter can see" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.sentences(this.text).find((part) => (/\bfuture self is destroyed\b[^.]*\bsaving throw\b/i).test(part));
    if (!sentence) return [];
    const save = this.saveExtra("Future Self Destroyed", "ddbFutureSelfSav", sentence, {
      activationOverride: specialActivation("The drifter's future self is destroyed"),
      targetOverride: selfTarget(),
      rangeOverride: selfRange(),
    });
    if (!save) return [];
    // extra() keeps secondary rolls effect-free; this one applies the Stunned condition
    return [{ ...save, overrides: { ...save.overrides, noeffect: false } }];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Status: Stunned",
        statuses: ["Stunned"],
        activityTypesMatch: ["save"],
        options: { expiry: "targetEnd" },
      },
    ];
  }

}
