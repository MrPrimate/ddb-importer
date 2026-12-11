import DDBEnricherData from "../data/DDBEnricherData";
import { finishOwnUseCasts } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Stonebreaker's Breastplate (Bigby Presents: Glory of the Giants): resistance to bludgeoning,
 * piercing and slashing damage and immunity to Prone (DDB's). Invoking the rune casts wall of stone
 * (DC 14) once per dawn (DDB's item spell or the cast read from the description); the Advantage on saves to keep concentrating on it is in the cast's
 * condition, as it applies to that one spell.
 */
export default class StonebreakersBreastplate extends DDBEnricherData {

  static CASTS = [{
    spell: "Wall of Stone",
    dc: 14,
    activation: actionActivation("You have Advantage on saving throws to maintain concentration on this casting"),
  }];

  override async cleanup(): Promise<void> {
    finishOwnUseCasts(this, StonebreakersBreastplate.CASTS);
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
