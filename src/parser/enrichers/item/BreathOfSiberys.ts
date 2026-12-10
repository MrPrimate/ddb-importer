import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Breath of Siberys (Exploring Eberron), a single-use globe: Dissolve, a Magic action, crushes it on
 * a staff's charging plate to restore 1d4 of the staff's charges (rolled here, added to the staff by
 * hand) or primes arcane artillery, and spends the globe's one use.
 */
export default class BreathOfSiberys extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Dissolve",
      activationType: "action",
      activationCondition: "Crush the globe against a charged staff's engraved brass plate, restoring 1d4 of its charges, or prime arcane artillery with it",
      overrideActivation: true,
      addItemConsume: true,
      itemConsumeValue: "1",
      targetType: "object",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: instantDuration(),
        roll: { prompt: false, visible: true, formula: "1d4", name: "Charges Restored" },
      } as Partial<I5eActivity>,
    };
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
