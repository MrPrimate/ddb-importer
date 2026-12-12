import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * A successful save still takes the full 8d6 Necrotic: it only avoids Prone and being moved up to
 * 40 feet. DDB's Prone carried a zero-length duration; Prone lasts until the creature stands.
 */
export default class FistOfYogSothoth extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fist of Yog-Sothoth: Prone",
        activityMatch: "Cast",
        statuses: ["Prone"],
      },
    ];
  }

}
