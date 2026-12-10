import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Arcane Battery (Netheril's Fall): a Magic action touching it to a magic item that regains charges
 * daily restores 1d4 + 1 of them, and the battery loses its magic (its one use). The parse targeted
 * nothing and rolled nothing; the charges go back on the other item by hand.
 */
export default class ArcaneBattery extends DDBEnricherData {

  // the battery's one use never comes back, so a use spent in Foundry survives a re-import
  override get override(): IDDBOverrideData {
    return { retainUseSpent: true };
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Recharge an Item",
      activationType: "action",
      targetType: "object",
      targetCount: 1,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        roll: { prompt: false, visible: true, formula: "1d4 + 1", name: "Charges Regained" },
        duration: instantDuration(),
      },
    };
  }

}
