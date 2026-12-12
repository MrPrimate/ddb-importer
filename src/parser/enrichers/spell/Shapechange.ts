import DDBEnricherData from "../data/DDBEnricherData";
import { activityTransform, transformProfile, transformSettings } from "../data/ActivityShapes";

export default class Shapechange extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      name: "Cast",
      data: {
        transform: activityTransform({ customize: true, preset: "polymorph" }),
        settings: transformSettings({
          effects: this.is2014
            ? [
              "origin",
              "otherOrigin",
              "class",
              "feat",
              "equipment",
              "spell",
            ]
            : [
              "origin",
              "otherOrigin",
              "spell",
            ],
          keep: this.is2014
            ? [
              "mental",
              "saves",
              "skills",
              "gearProf",
              "languages",
              "class",
              "feats",
              "items",
              "spells",
              "type",
              "hp",
            ]
            : [
              "mental",
              "saves",
              "skills",
              "gearProf",
              "languages",
              "class",
              "items",
              "spells",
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
            cr: "max(@details.level, @details.cr)",
            types: [
              "aberration",
              "beast",
              "celestial",
              "dragon",
              "elemental",
              "fey",
              "fiend",
              "giant",
              "humanoid",
              "monstrosity",
              "ooze",
              "plant",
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
          name: "Change Form",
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
              "type": "self",
            },
          },
        },
      },
    };
  }

}
