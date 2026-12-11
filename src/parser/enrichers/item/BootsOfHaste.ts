import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts, itemUses } from "./_ItemActivities";
import { bonusActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Boots of Haste (Tal'Dorei Campaign Setting Reborn): click the heels together to cast haste on
 * yourself as a bonus action once per dawn (its own use), without the lethargy when it ends; the
 * cast is DDB's item spell or the one read from the description.
 */
export default class BootsOfHaste extends DDBEnricherData {

  static CASTS = [{
    spell: "Haste",
    activation: bonusActivation("On yourself; you don't suffer the lethargy when the spell ends"),
    range: { value: "", units: "self" as const },
    target: targetPatch({
      type: "self",
      count: "",
      choice: false,
      special: "",
      template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
      prompt: false,
    }) as Omit<I5eActivityTarget, "override">,
  }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, BootsOfHaste.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }
}
