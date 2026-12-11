import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, durationPatch, feetRange, rangePatch, targetPatch } from "../data/ActivityShapes";

export default class FarStep extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast and Teleport",
      activationType: "bonus",
      overrideActivation: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "self",
          count: "1",
          prompt: false,
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Teleport Again",
          type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        },
        build: {
          noSpellslot: true,
          generateAttack: false,
          generateConsumption: true,
          generateDamage: false,
          generateDuration: true,
          generateRange: true,
          generateSave: false,
          generateTarget: true,
          activationOverride: activityActivation({
            type: "bonus",
          }),
          rangeOverride: rangePatch({ units: "ft", value: "60", special: "" }),
          targetOverride: targetPatch({
            type: "self",
            count: "1",
            prompt: false,
          }),
          durationOverride: durationPatch({ units: "inst", concentration: false }),
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
        },
      },
    ];
  }

}
