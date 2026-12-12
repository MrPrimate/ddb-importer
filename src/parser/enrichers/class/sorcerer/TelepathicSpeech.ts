import DDBEnricherData from "../../data/DDBEnricherData";
import { durationPatch, rangePatch } from "../../data/ActivityShapes";

export default class TelepathicSpeech extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      targetCount: "1",
      data: {
        range: rangePatch({ units: "mi", value: "max(1, @abilities.cha.mod)" }),
        duration: durationPatch({
          value: `@classes.${this.classIdentifier("Sorcerer")}.levels`,
          units: "minute",
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Telepathic Speech",
      changes: [],
    }];
  }

}
