import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, setItemCastDetails } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Mistwalker Armor (The Griffon's Saddlebag: Book Two): once per dawn an action casts fog cloud at 2nd
 * level (DDB's cast on its own dawn use). Fog doesn't obscure your vision, and in opaque fog you can
 * spend movement to teleport to an unoccupied space you can see in the fog, foot for foot (Fog Step).
 */
export default class MistwalkerArmor extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const step = itemFeature("Fog Step", {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      condition: "While you're in opaque fog: use your movement to teleport to an unoccupied space you can see in the fog, spending movement equal to the distance (deduct it from your remaining movement by hand). Fog doesn't obscure your vision",
    });
    // a self-range teleport otherwise moves you 0 feet
    foundry.utils.setProperty(step, "overrides.data.teleport", { override: true, units: "ft", value: "@attributes.movement.walk" });
    return [step];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Fog Cloud": { level: 2, activation: actionActivation("While wearing the armor") },
    });
  }

}
