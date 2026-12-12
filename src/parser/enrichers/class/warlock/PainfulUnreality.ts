import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class PainfulUnreality extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      data: {
        damage: damagePatch({ onSave: "half" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isAction) return [];
    return [
      {
        name: "Painful Unreality: Stunned",
        statuses: ["Stunned"],
        options: {
          expiry: "targetEnd",
          description: "Stunned until the end of its next turn (on a failed save only).",
        },
      },
    ];
  }

}
