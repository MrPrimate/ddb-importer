import DDBEnricherData from "../../data/DDBEnricherData";
import { activityConsumption, damagePatch, rangePatch, spellSlotTarget } from "../../data/ActivityShapes";

export default class IntertwinedFate extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      targetType: "creature",
      data: {
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 8,
              type: "force",
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
        consumption: activityConsumption({
          targets: [spellSlotTarget("1", "1", { scalingMode: "level" })],
          scaling: true,
        }),
        range: rangePatch({ units: "ft", value: "30" }),
      },
    };
  }

}
