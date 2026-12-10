import { activityDuration } from "../../data/ActivityShapes";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "a 60-foot radius sphere from a point within range (150 ft.) ... These effects last for 1
 * minute": the parser builds the sphere and the save's effect, but reads neither the placement range
 * nor the duration. The activity's duration is stamped on the applied effect. The action and attack
 * limits stay in the description.
 */
export default class UmberleesWake extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData | null {
    const range = (/\bwithin range \((\d+) ft\.?\)/i).exec(this.text);
    const minutes = (/\bthese effects last for (\d+) minutes?\b/i).exec(this.text);
    if (!range && !minutes) return null;
    return {
      ...(range ? { rangeValue: Number(range[1]), rangeType: "ft", overrideRange: true } : {}),
      ...(minutes ? { data: { duration: activityDuration({ units: "minute", value: minutes[1] }) } } : {}),
    };
  }

}
