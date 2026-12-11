import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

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
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the start of each of your turns, if the vehicle has at least 1 Hit Point",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The touched vehicle",
          template: templatePatch(),
          override: true,
        }),
        build: {
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "2 * @mod", type: "healing", scalingMode: "none", scalingNumber: null }),
        },
      }),
    ];
  }

}
