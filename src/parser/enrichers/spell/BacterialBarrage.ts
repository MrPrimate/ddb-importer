import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * DDB put both dice on one attack, so both rolled. The cast is the 1d8 attack, and Attack (Poisoned
 * or Diseased) is the same attack with the 1d12 for a target that is Poisoned or has a disease.
 * Both gain a die at 5th, 11th and 17th level.
 */
export default class BacterialBarrage extends DDBEnricherData {

  static damagePart(denomination: number): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ number: 1, denomination, type: "necrotic", scalingMode: "whole", scalingNumber: 1 });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Attack",
      data: {
        sort: 1,
        damage: damagePatch({ parts: [BacterialBarrage.damagePart(8)] }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Attack (Poisoned or Diseased)",
          data: {
            sort: 2,
            damage: damagePatch({ parts: [BacterialBarrage.damagePart(12)] }),
          },
        },
      },
    ];
  }

}
