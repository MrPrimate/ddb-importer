import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastManualUse } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Gateway Ring: tossed into a space within 10 feet, the ring becomes a portal duplicating gate for up
 * to a minute, aimed at a precise location on any plane (your own included) rather than a creature,
 * and once used it can't be again until 10 days have passed. dnd5e has no such period, so the cast has one use restored by hand, kept across a
 * re-import. The parser's utility is Close Portal: speaking the command word again as an action while
 * touching the portal ends it early, for no cost.
 */
export default class GatewayRing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Close Portal",
      activationType: "action",
      activationCondition: "Speak the ring's command word again while touching the portal with your hand; the ring returns to your hand",
      noConsumeTargets: true,
      noTemplate: true,
      rangeType: "touch",
      overrideRange: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override async cleanup(): Promise<void> {
    setItemCastManualUse(this.data, ["Gate"]);
    setItemCastDetails(this.data, {
      Gate: {
        activation: {
          type: "action",
          value: 1,
          condition: "A precise location on any plane, your own included, not a creature; restore the use once 10 days have passed",
        },
        range: { value: "10", units: "ft" },
      },
    });
  }

}
