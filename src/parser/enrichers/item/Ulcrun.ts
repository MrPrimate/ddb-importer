import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Ulcrun (Forgotten Realms: Adventures in Faerûn): a DC 15 Constitution save or 6d6 poison and an
 * Exhaustion level (by hand); a success takes nothing. The parse left the save's damage outcome blank,
 * which dnd5e repairs to half.
 */
export default class Ulcrun extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { data: { damage: damagePatch({ onSave: "none" }) } };
  }

}
