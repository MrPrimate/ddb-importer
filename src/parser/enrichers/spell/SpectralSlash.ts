import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The spectral copy's melee spell attack against a creature within 20 feet deals 1d8 of the
 * caster's weapon's damage type (+1d8 per slot level above 1st), so the part offers every type
 * (DDB parsed "all"). The dash and Attack action that follow are text.
 */
export default class SpectralSlash extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: DDBEnricherData.allDamageTypes(), scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: {
        target: targetPatch({ type: "creature", count: "1", choice: false, special: "", override: true }),
      },
    };
  }

}
