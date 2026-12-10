import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch } from "../../data/ActivityShapes";

export default class SongOfRest extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      data: {
        duration: durationPatch({ units: "hour", value: "1" }),
        healing: DDBEnricherData.basicDamagePart({
          customFormula: `@scale.${this.classIdentifier("Bard")}.song-of-rest`,
          types: ["healing"],
        }),
      },
    };
  }
}
