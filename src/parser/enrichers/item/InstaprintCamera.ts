import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { activityRange, instantDuration } from "../data/ActivityShapes";

/**
 * Instaprint Camera (Obojima: Tales from the Tall Grass): its photos show a faint aura of the
 * school of magic around a magical creature or object. Its 1d12 + 4 film cards, sixteen at the
 * roll's maximum, are the item's uses; Take a Photo spends one (the parse had a single use).
 */
export default class InstaprintCamera extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Take a Photo",
      activationType: "action",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      noTemplate: true,
      targetType: "creatureOrObject",
      targetCount: "1",
      data: {
        range: activityRange({ units: "spec", value: "", special: "The subject of the photo" }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "16");
  }

}
