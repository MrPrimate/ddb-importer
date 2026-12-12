import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, itemUsesTarget, rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class Bloodstitch extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? null : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    return {
      activationType: "action",
      addItemConsume: true,
      itemConsumeTargetName: "Stolen Power",
      itemConsumeValue: "3",
      additionalConsumptionTargets: [
        itemUsesTarget(),
      ],
      data: {
        range: rangePatch({ units: "self" }),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: true,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" }),
        }),
        damage: damagePatch({
          onSave: "half",
          parts: [
            DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, type: "necrotic" }),
          ],
        }),
      },
    };
  }

}
