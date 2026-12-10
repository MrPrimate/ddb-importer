import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class MindLink extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Grant Telepathy",
      data: {
        range: rangePatch({ units: "spec", special: "Within sight" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    // const value = this.ddbParser.isMuncher ? 10 : "";
    return [
      {
        name: "Mind Link: Telepathy",
        activityMatch: "Grant Telepathy",
        changes: [
          DDBEnricherData.ChangeHelper.unsignedAddChange(";Telepathy (Only with Origin Character)", 10, "system.traits.languages.custom"),
        ],
        data: {
          duration: {
            value: 3600,
            units: "seconds",
          },
        },
      },
      {
        name: "Mind Link: Telepathy",
        options: {
          transfer: true,
        },
        changes: [
          DDBEnricherData.ChangeHelper.customChange("@details.level * 10", 10, "system.traits.languages.communication.telepathy.value"),
        ],
      },
    ];
  }

}
