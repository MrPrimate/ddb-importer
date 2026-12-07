import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Thomas's Dimensional Trousers (The Griffon's Saddlebag: Book Two): four pockets, each holding up
 * to 20 pounds and 2 cubic feet, with the trousers always weighing 1 pound. The container holds the
 * pockets' combined 80 pounds and 8 cubic feet; each pocket's own limit, the action to retrieve an
 * item and the rupture are text.
 */
export default class ThomassDimensionalTrousers extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const system = this.data.system as I5eContainerSystemData;
    // the parser sets no capacity on a container
    system.capacity = {
      volume: { value: 8, units: "cubicFoot" },
      weight: { value: 80, units: "lb" },
    };
  }

}
