import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activitySave, targetPatch } from "../data/ActivityShapes";

/**
 * Mace of Disruption: fiends and undead hit by the mace are Frightened until the end of your next turn on a failed DC 15 Wisdom save.
 */
export default class MaceOfDisruption extends DDBEnricherData {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Frighten",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          saveOverride: activitySave({ ability: ["wis"], dc: "15" }),
          activationOverride: activityActivation({ type: "action", condition: "When you hit a Fiend or Undead" }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
          }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frightened",
        activityMatch: "Frighten",
        statuses: ["Frightened"],
        data: {
          duration: {
            value: 6,
            expiry: "turnEnd",
            expired: null,
          },
        },
        options: {
          transfer: false,
        },
      },
    ];
  }

}
