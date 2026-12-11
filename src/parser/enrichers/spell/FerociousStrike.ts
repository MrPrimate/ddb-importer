import DDBEnricherData from "../data/DDBEnricherData";
import { actionActivation } from "../data/ActivityShapes";

/**
 * The caster makes one weapon attack with the weapon itself; on a hit this cantrip's damage is the
 * extra 1d4 (2d4, 3d4 and 4d4 at character levels 5, 11 and 17) of the weapon's damage type, so
 * the part offers every type and doubles on a Critical Hit. DDB parsed "additional" as the type.
 */
export default class FerociousStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Extra Damage",
      removeDamageParts: true,
      allowCritical: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: DDBEnricherData.allDamageTypes(), scalingMode: "whole", scalingNumber: 1 }),
      ],
      data: {
        activation: actionActivation("Make one weapon attack; this damage is added if it hits, of the weapon's damage type"),
      },
    };
  }

}
