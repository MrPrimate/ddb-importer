import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallback, finishOwnUseCasts, itemUses, ownUseCasts } from "./_ItemActivities";

/**
 * Chime of Exile (Vecna: Eve of Ruin): while holding it, cast banishment (DC 20) as an action once per
 * dawn (its own use); a target with 50 hit points or fewer automatically fails its save. The parsed
 * utility, Cast Banishment, spends the item's dawn use instead (kept spent across a re-import) when
 * the spell is not in the compendium.
 */
export default class ChimeOfExile extends DDBEnricherData {

  static FALLBACK = "Cast Banishment";

  static CASTS = [{
    spell: "Banishment",
    dc: 20,
    activation: { type: "action" as const, value: 1, condition: "A target with 50 hit points or fewer automatically fails its saving throw" },
  }];

  override get activity(): IDDBActivityData {
    return {
      name: ChimeOfExile.FALLBACK,
      activationType: "action",
      activationCondition: "Cast banishment (DC 20); a target with 50 hit points or fewer automatically fails its saving throw",
      addItemConsume: true,
      data: { visibility: { requireMagic: true } },
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCasts(this, ChimeOfExile.CASTS);
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, ChimeOfExile.CASTS);
    dropCastFallback(this, ChimeOfExile.CASTS[0].spell, ChimeOfExile.FALLBACK);
  }

  override get override(): IDDBOverrideData {
    return { ...itemUses(this, "1", [{ period: "dawn", type: "recoverAll", formula: "" }]), retainActivityUseSpent: true };
  }

}
