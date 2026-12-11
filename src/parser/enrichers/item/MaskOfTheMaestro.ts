import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails } from "./_ItemActivities";
import { durationPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Mask of the Maestro (Grim Hollow Campaign Guide): 3 charges, no recovery stated (DDB's), each
 * casting Polymorph on yourself with a maximum duration of 1 minute. The curse keeps you from
 * removing the mask.
 */
export default class MaskOfTheMaestro extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      Polymorph: {
        range: { value: "", units: "self" },
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
        duration: durationPatch({ units: "minute", value: "1", special: "", concentration: true }),
      },
    });
  }

}
