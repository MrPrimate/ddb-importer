import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";

/**
 * Gorgon Hide Mail (Frontiers of Eberron: Quickstone): Advantage on saves against magical effects
 * that would Restrain or Petrify you, as an AC5e opt-in (without AC5e, a disabled effect to enable
 * for such a save).
 */
export default class GorgonHideMail extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSaveAdvantage(
      "Gorgon Hide Mail",
      "A magical effect that would cause you to be Restrained or Petrified",
      "Advantage on saving throws against any magical effect that would cause you to be Restrained or Petrified.",
    );
  }

}
