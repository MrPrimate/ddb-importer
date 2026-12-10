import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Ancient Horn (Dr Dhrolin's Dictionary of Dinosaurs): a Bard's spellcasting focus (described).
 * Once per day, as an action, the horn sounds a deep note only the bearer and their allies hear,
 * wherever they are in the multiverse. DDB's action had no daily use.
 */
export default class AncientHorn extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Sound the Horn",
      activationType: "action",
      activationCondition: "Only you and your allies hear it, wherever they are in the multiverse; the note conveys no information",
      overrideActivation: true,
      addItemConsume: true,
      targetType: "ally",
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "Anywhere in the multiverse", override: true },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
