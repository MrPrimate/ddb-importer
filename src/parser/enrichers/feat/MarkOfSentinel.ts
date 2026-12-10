import Generic from "./Generic";
import { rangePatch } from "../data/ActivityShapes";

export default class MarkOfSentinel extends Generic {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [{
      init: {
        name: `Vigilant Guardian`,
        type: Generic.ACTIVITY_TYPES.UTILITY,
      },
      build: {
        generateDamage: false,
        generateHealing: true,
        generateRange: true,
        generateConsumption: true,
      },
      overrides: {
        targetType: "ally",
        activationType: "reaction",
        data: {
          range: rangePatch({ units: "ft", value: 5 }),
        },
      },
    }];

  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }
}
