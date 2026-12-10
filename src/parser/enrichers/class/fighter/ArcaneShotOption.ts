import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class ArcaneShotOption extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return this.isAction ? null : DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    return {
      data: {
        damage: {
          onSave: "full",
          critical: { allow: true },
        },
        range: rangePatch({ units: "spec", value: null }),
      },
    };
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get addAutoAdditionalActivities(): boolean {
    return true;
  }

  override get builtFeaturesFromActionFilters(): any[] {
    return [this.name];
  }

}
