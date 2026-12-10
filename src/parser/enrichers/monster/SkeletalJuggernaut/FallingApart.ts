import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "If the juggernaut does not have all of its hit points at the start of its turn, it loses 10 hit
 * points": a start of turn loss that only happens while it is hurt, so a special activation with
 * the condition rather than an every-turn trigger.
 */
export default class FallingApart extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    if (!(/\bdoes not have all of its hit points at the start of its turn\b/i).test(this.text)) return null;
    return {
      activationType: "special",
      activationCondition: "Start of its turn, while below its hit point maximum",
      overrideActivation: true,
    };
  }

}
