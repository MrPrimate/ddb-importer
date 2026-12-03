import DDBEnricherData from "../data/DDBEnricherData";
import { dropOwnUseCastFallbacks, finishOwnUseCasts, ownUseCastFallbacks, ownUseCasts } from "./_ItemActivities";

/**
 * Rod of the Sovereigns' Servant (Where Evil Lives): while holding it you cast speak with dead at
 * will, and animate dead (as a 5th-level spell), bestow curse, geas and raise dead each once per
 * dusk, with your own spell save DC. DDB ships no item spells; a Cast utility per spell stands in when
 * the spell is not in the compendium. The parsed action utility is kept.
 */
export default class RodOfTheSovereignsServant extends DDBEnricherData {

  // each spell's own casting time, so a "Cast" fallback shows it too
  static CASTS: Parameters<typeof ownUseCasts>[1] = [
    { spell: "Speak with Dead", atWill: true, activation: { type: "action", value: 1, condition: "" } },
    { spell: "Animate Dead", period: "dusk", level: 5, activation: { type: "minute", value: 1, condition: "As a 5th-level spell" } },
    { spell: "Bestow Curse", period: "dusk", activation: { type: "action", value: 1, condition: "" } },
    { spell: "Geas", period: "dusk", activation: { type: "minute", value: 1, condition: "" } },
    { spell: "Raise Dead", period: "dusk", activation: { type: "hour", value: 1, condition: "" } },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...ownUseCastFallbacks(RodOfTheSovereignsServant.CASTS),
      ...ownUseCasts(this, RodOfTheSovereignsServant.CASTS),
    ];
  }

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, RodOfTheSovereignsServant.CASTS);
    dropOwnUseCastFallbacks(this, RodOfTheSovereignsServant.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
