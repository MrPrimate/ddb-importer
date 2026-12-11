import DDBEnricherData from "../../data/DDBEnricherData";
import { usesPatch } from "../../data/ActivityShapes";

export default class SorceryPoints extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    // 2014 sorcerers ship "Convert Sorcery Points", which DDBAction skips as a standalone
    // document so that it can live here instead
    return this.is2014
      ? [{ action: { name: "Convert Sorcery Points", type: "class" } }]
      : [{ action: { name: "Font of Magic: Sorcery Points", type: "class" } }];

  }

  override get override(): IDDBOverrideData {
    return {
      data: {
        system: {
          uses: usesPatch({
            max: `@scale.${this.classIdentifier("Sorcerer")}.points`,
          }),
        },
      },
    };
  }

}
