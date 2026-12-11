import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, targetPatch } from "../data/ActivityShapes";

export default class TreeStride extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      targetSelf: true,
      data: {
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
          name: "Travel Through Tree",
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
          activationOverride: {
            type: "special",
            condition: "Costs 5 feet of movement and requires eligible living trees",
          },
          rangeOverride: {
            value: "500",
            units: "ft",
            special: "Between eligible living trees; tree restrictions are adjudicated manually.",
          },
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
