import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class TableTurner extends DDBEnricherData {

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
        name: "Table-Turner: Poisoned",
        statuses: ["Poisoned"],
        options: {
          expiry: "targetEnd",
          description: "Poisoned until the end of its next turn (failed save only).",
        },
      },
    ];
  }

}
