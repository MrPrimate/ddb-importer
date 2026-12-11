import DDBEnricherData from "../../data/DDBEnricherData";
import _BloodCurse from "./_BloodCurse";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * Order of the Lycan, 18th level. The document is built from the DDB action
 * ("Hybrid Transformation Mastery: Blood Curse of the Howl" keeps
 * "Hybrid Transformation Mastery" as its originalName), so this enricher
 * resolves by the action name rather than through a NAME_HINTS alias.
 */
export default class BloodCurseOfTheHowl extends _BloodCurse {

  override get curseName(): string {
    return "Blood Curse of the Howl";
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: this.curseName,
      targetType: "creature",
      activationType: "action",
      rangeSelf: true,
      data: {
        target: targetPatch({
          special: "Each creature within range that can hear you. You can choose any number of creatures you can see to be unaffected.",
          template: templatePatch({ contiguous: false, type: "radius", size: "30", units: "ft" }),
        }),
        save: {
          ability: ["wis"],
          dc: this.hemocraftSaveDC,
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: this.amplifiedName,
          activationCondition: _BloodCurse.AMPLIFY_CONDITION,
          data: {
            target: targetPatch({
              template: templatePatch({ size: "60" }),
            }),
          },
        },
      },
      this.amplifyCostActivity,
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Howl",
        activitiesMatch: [this.curseName, this.amplifiedName],
        options: {
          expiry: "sourceEnd",
          description: "You are frightened of the blood hunter. If you failed the saving throw by 5 or more, you are also stunned while frightened in this way. On a success you are immune to this blood curse for the next 24 hours.",
        },
        statuses: ["Frightened"],
      },
    ];
  }

}
