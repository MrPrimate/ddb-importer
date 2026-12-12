import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityTarget, selfRange } from "../../data/ActivityShapes";

/**
 * "If the elemental starts its turn within a strong wind ..., it makes a DC 10 Constitution saving
 * throw. On a failed save, the elemental has the Incapacitated condition until the end of its
 * turn": the save is made on the elemental's own turn, so the condition ends at the end of that
 * turn, and the save targets only the elemental. Whether it stands in a strong wind is by hand.
 */
export default class AversionToWind extends _MonsterFeatureSupport {

  get endsThisTurn(): boolean {
    return (/\bIncapacitated condition until the end of its turn\b/i).test(this.text);
  }

  /** The elemental saves for itself, so the save targets only it. */
  override get activity(): IDDBActivityData | null {
    if (!this.endsThisTurn) return null;
    return {
      targetType: "self",
      data: { range: selfRange(), target: activityTarget({ type: "self" }) },
    };
  }

  override async cleanup(): Promise<void> {
    if (!this.endsThisTurn) return;
    for (const effect of (this.document.effects ?? []) as I5eEffectData[]) {
      if (!(effect.statuses ?? []).includes("incapacitated")) continue;
      effect.duration = { ...effect.duration, expiry: "turnEnd" };
    }
  }

}
