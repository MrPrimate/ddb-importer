import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ender Pearl (Monstrous Compendium Vol. 3: Minecraft Creatures): throw it up to 60 feet; if it
 * lands in an unoccupied space big enough for you, you teleport there with what you wear and carry,
 * and the pearl disappears (its one use).
 */
export default class EnderPearl extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Throw the Pearl",
      activationType: "action",
      activationCondition: "If it lands in an unoccupied space big enough for you, you teleport there with everything you wear and carry",
      addItemConsume: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        range: { value: "60", units: "ft", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
