import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Yellow Death (Forgotten Realms: Adventures in Faerûn): a DC 13 Constitution save, 4d6 poison and
 * Poisoned for 1 minute on a failure, half the damage only on a success. The half is set rather than
 * left to dnd5e's repair of the parse's blank outcome.
 */
export default class YellowDeath extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { data: { damage: damagePatch({ onSave: "half" }) } };
  }

}
