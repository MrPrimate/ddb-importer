import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * At the start of each of the caster's turns the touched vehicle (with at least 1 Hit Point) regains
 * twice the caster's spellcasting modifier in Hit Points, the slot-free Hull Regeneration.
 */
export default class RegenerativeHull extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      slotFreeActivity({
        name: "Hull Regeneration",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: { type: "special", value: 1, condition: "At the start of each of your turns, if the vehicle has at least 1 Hit Point" },
        target: { override: true, affects: { count: "1", type: "creature", choice: false, special: "The touched vehicle" }, template: {} },
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "2 * @mod", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
      }),
    ];
  }

}
