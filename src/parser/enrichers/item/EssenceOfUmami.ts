import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Essence of Umami (Obojima: Tales from the Tall Grass): poured on food, it makes the food the
 * taster's ultimate culinary experience. Pour targets the food, as the parse aimed it at a creature.
 */
export default class EssenceOfUmami extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Pour",
      overrideTarget: true,
      noTemplate: true,
      activationCondition: "Whoever tastes the food has their own ultimate culinary experience",
      data: {
        target: targetPatch({
          type: "object",
          count: "1",
          choice: false,
          special: "Any food",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
