import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Everice Box (The Griffon's Saddlebag: Book One): a 25-pound container that holds up to 24 Rations
 * (or as much other food) and keeps them cold. Shrinking it, which halves its and its contents'
 * weight, and the DC 10 Strength (Athletics) check to free a creature stuck inside are by hand:
 * dnd5e containers have no activities.
 */
export default class EvericeBox extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const system = this.data.system as I5eContainerSystemData;
    // DDB's wondrous-item parse sets no capacity on a container
    system.capacity = { count: 24 };
  }

}
