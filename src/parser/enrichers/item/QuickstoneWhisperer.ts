import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastUses } from "./_ItemActivities";

/**
 * Quickstone Whisperer (Frontiers of Eberron: Quickstone): Mold Earth is cast at will (DDB gave it
 * Meld into Stone's once-per-dusk use) and Meld into Stone once per dusk. The primary use shifts a
 * 5-foot Cube of quickstone between its soft and wet forms, or fixes it for good. The symbiotic
 * attunement is described.
 */
export default class QuickstoneWhisperer extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Shape Quickstone",
      activationCondition: "A 5-foot Cube of quickstone: soft or wet, or irreversibly fixed",
      overrideActivation: true,
    };
  }

  override async cleanup(): Promise<void> {
    setItemCastUses(this.data as { system?: { activities?: Record<string, I5eActivity> } }, {
      unlimited: ["Mold Earth"],
      limited: ["Meld into Stone"],
      period: "dusk",
    });
  }

}
