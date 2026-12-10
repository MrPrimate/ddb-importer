import DDBEnricherData from "../data/DDBEnricherData";
import type DDBItem from "../../item/DDBItem";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Delerium Crystal Focus (Dungeons of Drakkenheim): +2 to spell attacks and spell save DCs and a
 * spellcasting focus (DDB's), and once per day a spell of 5th level or lower can be cast without
 * a spell slot (on the activity's own use; the slot is kept by hand), triggering an arcane anomaly.
 * A live munch also gives the item DDB's dawn pool, which nothing spends: it is cleared, and DDB's
 * spent count seeds the activity's use instead.
 */
export default class DeleriumCrystalFocus extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Draw on the Crystal",
      activationType: "special",
      activationCondition: "When you cast a spell of 5th level or lower: cast it without expending a spell slot; a random arcane anomaly is triggered",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "day", type: "recoverAll", formula: "" }] },
        duration: instantDuration(),
      },
    };
  }

  override async cleanup(): Promise<void> {
    const system = this.data.system as { activities?: Record<string, I5eActivity> };
    const draw = Object.values(system.activities ?? {}).find((activity) => activity.name === "Draw on the Crystal");
    const ddbItem = (this.ddbParser as DDBItem | undefined)?.ddbItem;
    const used = Number(ddbItem?.limitedUse?.numberUsed ?? ddbItem?.chargesUsed ?? 0);
    if (draw?.uses && used > 0) draw.uses.spent = Math.min(used, 1);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: { spent: 0, max: "", recovery: [] } };
  }

}
