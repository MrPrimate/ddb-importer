import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class MindLinkResponse extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: rangePatch({ units: "spec", special: "Within sight" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange(";Telepathy", 10, "system.traits.languages.custom"),
        ],
        options: { durationSeconds: 3600 },
      },
    ];
  }

}
