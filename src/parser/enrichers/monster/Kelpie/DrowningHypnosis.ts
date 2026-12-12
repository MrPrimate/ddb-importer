import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { durationPatch } from "../../data/ActivityShapes";

/**
 * The charm lasts while the kelpie concentrates, up to the printed minutes, as if on a spell: the
 * save carries a concentration duration, which the applied Charmed effect takes.
 */
export default class DrowningHypnosis extends _MonsterFeatureSupport {

  get minutes(): string | null {
    return (/\bmaintains concentration, up to (\d+) minutes\b/i).exec(this.text)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    const minutes = this.minutes;
    if (!minutes) return null;
    return { data: { duration: durationPatch({ units: "minute", value: minutes, concentration: true }) } };
  }

}
