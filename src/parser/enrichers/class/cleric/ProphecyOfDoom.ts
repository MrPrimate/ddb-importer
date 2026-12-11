import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch, targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class ProphecyOfDoom extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      addItemConsume: true,
      itemConsumeTargetName: "Channel Divinity",
      data: {
        range: rangePatch({ units: "ft", value: "120" }),
        target: targetPatch({
          template: templatePatch({ type: "radius", size: "15", units: "ft" }),
        }),
      },
    };
  }

}
