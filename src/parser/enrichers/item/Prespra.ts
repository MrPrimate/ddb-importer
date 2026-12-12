import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Prespra (Forgotten Realms: Adventures in Faerûn): a DC 11 Constitution save or 1d6 poison and
 * Poisoned (and Blinded); a success takes nothing. The parse left the save's damage outcome blank,
 * which dnd5e repairs to half.
 */
export default class Prespra extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { data: { damage: damagePatch({ onSave: "none" }) } };
  }

}
