import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { activityRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Hogs' Wash (Grim Hollow Campaign Guide): drinking it gives you the effect of a Remove Curse spell,
 * so DDB's cast targets the drinker rather than the spell's touched creature or object.
 */
export default class HogsWash extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Remove Curse": {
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
