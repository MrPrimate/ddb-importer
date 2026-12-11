import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * Robe of Eyes: darkvision and truesight to 120 feet while worn, and the Constitution saves against light and daylight spells.
 */
export default class RobeOfEyes extends DDBEnricherData {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Light Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          saveOverride: activitySave({ ability: ["con"], dc: "11" }),
          activationOverride: activityActivation({ type: "action", condition: "A Light spell cast within 5 feet" }),
          targetOverride: targetPatch({
            type: "self",
            count: "",
            choice: false,
            special: "",
          }),
        },
        overrides: {
          rangeSelf: true,
        },
      },
      {
        init: {
          name: "Daylight Save",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          saveOverride: activitySave({ ability: ["con"], dc: "15" }),
          activationOverride: activityActivation({ type: "action", condition: "A Daylight spell cast within 5 feet" }),
          targetOverride: targetPatch({
            type: "self",
            count: "",
            choice: false,
            special: "",
          }),
        },
        overrides: {
          rangeSelf: true,
        },
      },
    ];
  }

}
