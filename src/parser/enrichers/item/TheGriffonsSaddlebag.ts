import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The Griffon's Saddlebag (The Griffon's Saddlebag: Book Two), an artifact that functions as a bag of
 * holding (500 pounds and 64 cubic feet) and always weighs 3 pounds. dnd5e containers have no
 * activities or uses, so its 8 charges (1d6 + 2 back at dawn) and the spells they cast (detect magic,
 * identify and legend lore, and the further spells the GM may offer) are used by hand.
 */
export default class TheGriffonsSaddlebag extends DDBEnricherData {

  override async cleanup(): Promise<void> {
    const system = this.data.system as I5eContainerSystemData & { uses?: unknown };
    // the parser sets no capacity on a container
    system.capacity = {
      volume: { value: 64, units: "cubicFoot" },
      weight: { value: 500, units: "lb" },
    };
    // a container has no uses; the charges are tracked by hand
    delete system.uses;
  }

}
