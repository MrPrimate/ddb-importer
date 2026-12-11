import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Three spectral duplicates each make a melee spell attack against a creature within 30 feet, 4d8
 * of the caster's weapon's damage type (+2d8 per slot level above 3rd), so the part offers every
 * type (DDB parsed "all"). The Bonus Action dash and weapon attack are text.
 */
export default class SpectralFury extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Duplicate Attack",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 4, denomination: 8, types: DDBEnricherData.allDamageTypes(), scalingMode: "whole", scalingNumber: 2 }),
      ],
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "Make one attack for each of the three duplicates",
          override: true,
        }),
      },
    };
  }

}
