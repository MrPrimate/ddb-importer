import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, finishOwnUseCasts, itemUses, ownUseCasts } from "./_ItemActivities";

/**
 * Boots of Haste (Tal'Dorei Campaign Setting Reborn): click the heels together to cast haste on
 * yourself as a bonus action once per dawn (its own use), without the lethargy when it ends. The
 * parsed utility spends the item's dawn use instead (kept spent across a re-import) when the spell
 * is not in the compendium.
 */
export default class BootsOfHaste extends DDBEnricherData {

  static FALLBACK = "Cast Haste";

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

  override get activity(): IDDBActivityData {
    return {
      name: BootsOfHaste.FALLBACK,
      activationType: "bonus",
      activationCondition: "Cast haste on yourself; you don't suffer the lethargy when it ends",
      addItemConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCasts(this, BootsOfHaste.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, BootsOfHaste.CASTS);
    dropCastFallback(this, BootsOfHaste.CASTS[0].spell, BootsOfHaste.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }

}
