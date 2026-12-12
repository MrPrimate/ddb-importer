import DDBEnricherData from "../data/DDBEnricherData";
import { activityTransform, transformProfile, transformSettings } from "../data/ActivityShapes";

export default class Shapechanger extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TRANSFORM;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      data: {
        transform: activityTransform({ customize: true, preset: "polymorph" }),
        settings: transformSettings({
          effects: ["origin", "otherOrigin", "spell"],
          keep: ["mental", "saves", "skills", "languages", "class", "spells", "type", "hp"],
          tempFormula: "@source.attributes.hp.max + 20",
          preset: "polymorph",
          transformTokens: true,
        }),
        profiles: [
          transformProfile({
            cr: "10",
            types: ["beast", "humanoid", "monstrosity"],
          }),
        ],
      },
    };
  }
}
