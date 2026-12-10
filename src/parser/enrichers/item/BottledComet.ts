import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Bottled Comet (Dungeons of Drakkenheim): thrown up to 30 feet as an action, it shatters in a
 * 20-foot-radius burst: a DC 15 Constitution save or 8d6 necrotic and a level of contamination
 * (tracked by hand), and an arcane anomaly at the point of impact. DDB types it a wondrous item,
 * so it keeps one spent use.
 */
export default class BottledComet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw",
      activationType: "action",
      activationCondition: "A failed save also gives one level of contamination; an arcane anomaly occurs at the point of impact",
      targetType: "creature",
      overrideTarget: true,
      overrideTemplate: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        damage: { onSave: "none" },
        target: {
          override: true,
          template: { count: "", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" },
          affects: { count: "", type: "creature", choice: false, special: "" },
          prompt: true,
        },
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
