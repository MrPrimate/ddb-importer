import DDBEnricherData from "../data/DDBEnricherData";

/**
 * End Crystal (Monstrous Compendium Vol. 3: Minecraft Creatures): a Large object (AC 11, 30 hit
 * points) that explodes when destroyed: each creature in a 20-foot-radius sphere makes a DC 15
 * Dexterity save, taking 6d6 force, half on a success.
 */
export default class EndCrystal extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Explode",
      activationType: "special",
      activationCondition: "When the crystal is destroyed (AC 11, 30 hit points; vulnerable to bludgeoning and thunder, resistant to piercing and slashing, immune to poison and psychic)",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          prompt: true,
          affects: { count: "", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "sphere", size: "20", width: "", height: "", units: "ft" },
        },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { onSave: "half" },
      },
    };
  }

}
