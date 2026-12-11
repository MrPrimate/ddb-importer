import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ramuh's Katar (The Pugilist Class): DDB's +2, Advantage on Initiative and extra 2d6 lightning on a
 * Critical Hit (the attack's extra critical damage). Jump is DDB's at-will cast, on yourself only.
 */
export default class RamuhsKatar extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      "Jump": {
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
      },
    });
  }

}
