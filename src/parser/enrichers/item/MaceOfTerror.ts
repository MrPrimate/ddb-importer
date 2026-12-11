import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Mace of Terror: Wave of Terror, a DC 15 Wisdom save in a 30-foot radius that frightens for 1 minute, drawn from the 3 charges.
 */
export default class MaceOfTerror extends DDBEnricherData {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Wave of Terror",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: true,
          saveOverride: activitySave({ ability: ["wis"], dc: "15" }),
          activationOverride: activityActivation({ type: "action", condition: "Spend 1 charge" }),
          targetOverride: targetPatch({
            type: "creature",
            count: "",
            choice: false,
            special: "",
            template: templatePatch({ count: "", type: "radius", size: "30", width: "", units: "ft" }),
          }),
        },
        overrides: {
          rangeSelf: true,
          addItemConsume: true,
        },
      },
    ];
  }

}
