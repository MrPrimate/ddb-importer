import DDBEnricherData from "../../data/DDBEnricherData";
import { rollPatch, usesPatch } from "../../data/ActivityShapes";

export default class FlashOfGenius extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.isAction ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData {
    if (!this.isAction) return {};
    return {
      activationType: "reaction",
      data: {
        roll: rollPatch({ formula: "max(@abilities.int.mod,1)", name: "Bonus Roll" }),
      },
    };
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    if (this.is2014) return {};
    if (!this.ddbParser.isMuncher) return {};
    return {
      uses: usesPatch({
        recovery: [{ period: "lr", type: "recoverAll", formula: undefined }],
      }),
    };
  }

}
