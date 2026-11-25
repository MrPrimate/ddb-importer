import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The save is DDB's, for an unwilling sleeper. The GM rolls on the transfer table; a mishap deals
 * 2d12 force to the creature or object and rolls again, a slot-free damage activity as each mishap
 * repeats it.
 */
export default class LunarTransfer extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: {
          override: true,
          prompt: false,
          affects: { count: "1", type: "creature", choice: false, special: "A sleeping creature, or an object that fits in a 10-foot cube" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Mishap",
        type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        activation: { type: "special", value: 1, condition: "A Mishap on the transfer table; the GM rolls on the table again" },
        target: { override: true, affects: { count: "1", type: "", choice: false, special: "The transferred creature or object" }, template: {} },
        build: {
          noeffect: true,
          generateDamage: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 12, type: "force", scalingMode: "none", scalingNumber: null }),
          ],
        },
      }),
    ];
  }

}
