import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Forcecage: the cage and the solid box are the two shapes; the parser keeps the Charisma save for teleporting out.
 */
export default class Forcecage extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Create Cage",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          noSpellslot: true,
          noConcentration: true,
          noeffect: true,
          generateUtility: true,
          activationOverride: activityActivation({
            type: "action",
            condition: "20-foot cube of bars",
          }),
          targetOverride: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "", type: "cube", size: "20", units: "ft" }),
          }),
        },
      },
      {
        init: {
          name: "Create Solid Box",
          type: DDBEnricherData.ACTIVITY_TYPES.UTILITY,
        },
        build: {
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          noSpellslot: true,
          noConcentration: true,
          noeffect: true,
          generateUtility: true,
          activationOverride: activityActivation({
            type: "action",
            condition: "10-foot cube of solid force",
          }),
          targetOverride: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "", type: "cube", size: "10", units: "ft" }),
          }),
        },
      },
    ];
  }

}
