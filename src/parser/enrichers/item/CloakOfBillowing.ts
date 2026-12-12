import DDBEnricherData from "../data/DDBEnricherData";
import { descriptionPatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/** Cloak of Billowing: the official Billow, a Bonus Action that makes the cloak billow for 1 minute. */
export default class CloakOfBillowing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      rangeSelf: true,
      name: "Billow",
      data: {
        description: descriptionPatch({ chatFlavor: "The cloak billows dramatically." }),
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "The Cloak of Billowing",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

}
