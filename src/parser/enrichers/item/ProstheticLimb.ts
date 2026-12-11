import DDBEnricherData from "../data/DDBEnricherData";
import { permanentDuration, targetPatch, touchRange } from "../data/ActivityShapes";

/**
 * Prosthetic Limb: it replaces a lost limb and is detached or reattached as an action. The 2014
 * record takes the official Tasha's shape, an action utility at touch range on yourself lasting
 * until removed. The official 2024 DMG copy has no activity, so the 2024 record keeps the parsed
 * description utility as it is.
 */
export default class ProstheticLimb extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    if (!this.is2014) return null;
    return {
      name: "Detach or Reattach",
      data: {
        range: touchRange(),
        target: targetPatch({ type: "self", count: "", choice: false, special: "", override: true }),
        duration: permanentDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
