import DDBEnricherData from "../data/DDBEnricherData";
import { usesPatch } from "../data/ActivityShapes";

/**
 * Pressure Capsule (Ghosts of Saltmarsh): a creature who swallows one ignores the effects of
 * swimming deeper than 100 feet. The parsed utility spends its one use; each capsule is used up, so
 * a stack spends one per use (with autoDestroy off the first use would leave the rest spent).
 */
export default class PressureCapsule extends DDBEnricherData {

  override get override(): IDDBOverrideData {
    return { data: { system: { uses: usesPatch({ autoDestroy: true }) } } };
  }

}
