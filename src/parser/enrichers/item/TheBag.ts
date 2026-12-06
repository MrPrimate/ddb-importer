import DDBEnricherData from "../data/DDBEnricherData";
import { utils } from "../../../lib/_module";

/**
 * The Bag (The Crooked Moon Part One), a container that works as a Bag of Holding: 500 pounds and
 * 64 cubic feet, its contents weightless. dnd5e containers have no activities or uses, so The Bag's
 * Claw and Lurker's Curse are used by hand, and DDB's Grappled effect for the claw is dropped.
 */
export default class TheBag extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    const system = this.data.system as I5eContainerSystemData & { uses?: unknown };
    // DDB's wondrous-item parse sets no capacity on a container
    system.capacity = {
      volume: { value: 64, units: "cubicFoot" },
      weight: { value: 500, units: "lb" },
    };
    system.properties = utils.addToProperties(system.properties ?? [], "weightlessContents") as TContainerProperties[];
    // the uses DDB's text parse found are the claw's, which a container can't hold
    delete system.uses;
  }

}
