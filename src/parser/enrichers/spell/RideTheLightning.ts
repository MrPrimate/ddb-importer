import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * The caster teleports along the line before the save, so the teleport is a separate activity used
 * as part of the casting. Both printings add 10 feet per slot level above 4th to the distance, so
 * the line's length and the teleport's range read the cast level. DDB sends the 2024 line as 5 feet
 * long and its damage without the 1d6 per level. The 2014 line catches creatures within 5 feet of
 * it, a 10-foot-wide band.
 */
export default class RideTheLightning extends DDBEnricherData {

  static DISTANCE = "60 + (10 * (@item.level - 4))";

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: {
            count: "",
            contiguous: false,
            type: "line",
            size: RideTheLightning.DISTANCE,
            width: this.is2014 ? "10" : "5",
            height: "",
            units: "ft",
          },
        },
      },
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          number: 4,
          denomination: 6,
          type: "lightning",
          scalingMode: "whole",
          scalingNumber: 1,
        }),
      ],
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Teleport",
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
            condition: "As part of casting Ride the Lightning, to the end of the line",
          },
          rangeOverride: {
            value: RideTheLightning.DISTANCE,
            units: "ft",
            special: "",
          },
          targetOverride: {
            prompt: false,
            affects: {
              count: "1",
              type: "self",
            },
            template: {},
          },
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
