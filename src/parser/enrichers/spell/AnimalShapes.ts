import DDBEnricherData from "../data/DDBEnricherData";
import { activityTransform, durationPatch, transformProfile, transformSettings } from "../data/ActivityShapes";

export default class AnimalShapes extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "willing",
      name: "Cast",
      data: {
        duration: durationPatch({ units: "hour", value: "24" }),
        transform: activityTransform({ customize: true, preset: "polymorph" }),
        settings: transformSettings({
          effects: [
            "origin",
            "otherOrigin",
            "spell",
          ],
          keep: this.is2014
            ? [
              "mental",
              "type",
            ]
            : [
              "mental",
              "languages",
              "type",
              "hp",
            ],
          merge: [],
          other: [],
          spellLists: [],
          tempFormula: this.is2014 ? "" : "@source.attributes.hp.max",
          minimumAC: "",
          preset: "polymorph",
          transformTokens: true,
        }),
        profiles: [
          transformProfile({
            cr: "4",
            sizes: [
              "tiny",
              "sm",
              "med",
              "lg",
            ],
            types: [
              "beast",
            ],
          }),
        ],
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Follow Up Animal Shape",
          noConsumeTargets: true,
          removeSpellSlotConsume: true,
          activationType: "action",
          data: {
            // a later change of form must not begin concentration again, ending the spell's
            duration: this.followUpDuration,
            settings: transformSettings({ tempFormula: "" }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          target: {
            affects: {
              "count": "",
              "type": "willing",
            },
          },
        },
      },
    };
  }

}
