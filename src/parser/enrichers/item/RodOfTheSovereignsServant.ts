import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts } from "./_ItemActivities";
import { actionActivation, activityActivation } from "../data/ActivityShapes";

/**
 * Rod of the Sovereigns' Servant (Where Evil Lives): while holding it you cast speak with dead at
 * will, and animate dead (as a 5th-level spell), bestow curse, geas and raise dead each once per
 * dusk, with your own spell save DC. The casts are DDB's item spells or the ones read from the
 * description. The parsed action utility is kept.
 */
export default class RodOfTheSovereignsServant extends DDBEnricherData {

  // each spell's own casting time
  static CASTS: Parameters<typeof finishOwnUseCasts>[1] = [
    { spell: "Speak with Dead", atWill: true, activation: actionActivation() },
    {
      spell: "Animate Dead",
      period: "dusk",
      level: 5,
      activation: activityActivation({ type: "minute", value: 1, condition: "As a 5th-level spell" }),
    },
    { spell: "Bestow Curse", period: "dusk", activation: actionActivation() },
    { spell: "Geas", period: "dusk", activation: activityActivation({ type: "minute", value: 1 }) },
    { spell: "Raise Dead", period: "dusk", activation: activityActivation({ type: "hour", value: 1 }) },
  ];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, RodOfTheSovereignsServant.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }
}
