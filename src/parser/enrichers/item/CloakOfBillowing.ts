import DDBEnricherData from "../data/DDBEnricherData";

/** Cloak of Billowing: the official Billow, a Bonus Action that makes the cloak billow for 1 minute. */
export default class CloakOfBillowing extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      rangeSelf: true,
      name: "Billow",
      data: {
        description: { chatFlavor: "The cloak billows dramatically." },
        target: { override: true, affects: { type: "object", count: "1", choice: false, special: "The Cloak of Billowing" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
      },
    };
  }

}
