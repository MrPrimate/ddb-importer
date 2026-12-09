import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemUses } from "./_ItemActivities";

/**
 * Boots of Haste (Tal'Dorei Campaign Setting Reborn): click the heels together to cast haste on
 * yourself as a bonus action once per dawn (its own use), without the lethargy when it ends; the
 * cast is DDB's item spell or the one read from the description.
 */
export default class BootsOfHaste extends DDBEnricherData {

  static CASTS = [{
    spell: "Haste",
    activation: { type: "bonus" as const, value: 1, condition: "On yourself; you don't suffer the lethargy when the spell ends" },
    range: { value: "", units: "self" as const },
    target: {
      prompt: false,
      affects: { count: "", type: "self", choice: false, special: "" },
      template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
    } as Omit<I5eActivityTarget, "override">,
  }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, BootsOfHaste.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
