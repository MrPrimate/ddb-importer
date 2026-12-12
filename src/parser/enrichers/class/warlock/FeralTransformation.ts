import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { activityTransform, transformProfile, transformSettings } from "../../data/ActivityShapes";

export default class FeralTransformation extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Transform",
          type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
        },
        overrides: {
          noConsumeTargets: true,
          name: "Transform",
          data: {
            transform: activityTransform({ mode: "", preset: "polymorph" }),
            settings: transformSettings({
              effects: [
                "origin",
                "otherOrigin",
                "spell",
              ],
              keep: [
                "mental",
                "spells",
                "type",
                "hp",
              ],
              merge: [
                "saves",
                "skills",
              ],
              tempFormula: "@source.attributes.hp.max",
              preset: "polymorph",
              transformTokens: true,
            }),
            profiles: this.is2014 || utils.getSetting<boolean>("adventure-policy-use2024-monsters")
              ? [
                transformProfile({ name: "Giant Spider#16895" }),
                transformProfile({ name: "Dire Wolf#16841" }),
                transformProfile({ name: "Giant Octopus#16888" }),
              ]
              : [
                transformProfile({ name: "Giant Spider#4775821" }),
                transformProfile({ name: "Dire Wolf#4775812" }),
                transformProfile({ name: "Giant Octopus#5195023" }),
              ],
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        flags: {
          midiProperties: {
            autoFailFriendly: true,
          },
        },
      },
    };
  }
}
