import DDBEnricherData from "../data/DDBEnricherData";
import { utils } from "../../../lib/_module";

/**
 * Eldritch Scarf (The Griffon's Saddlebag: Book One): a worn container whose extradimensional space
 * holds 60 pounds in up to 6 cubic feet, and which always weighs 1 pound. Retrieving an item with
 * its frayed hands (a Bonus Action) and its simple tasks within 5 feet (a Magic action) are by hand:
 * dnd5e containers have no activities.
 */
export default class EldritchScarf extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const system = this.data.system as I5eContainerSystemData;
    // DDB's wondrous-item parse sets no capacity on a container, and no weight on this one
    system.capacity = {
      volume: { value: 6, units: "cubicFoot" },
      weight: { value: 60, units: "lb" },
    };
    system.weight = { value: 1, units: "lb" };
    system.properties = utils.addToProperties(system.properties ?? [], "weightlessContents") as TContainerProperties[];
  }

}
