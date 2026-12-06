import DDBEnricherData from "../data/DDBEnricherData";
import { spellOfTheMark } from "./_SpellsOfTheMark";

/**
 * Dragonmark Reservoir (Exploring Eberron): DDB's 7 charges (1d6 + 1 back at dawn) stand. Cast a
 * Spell of the Mark casts a spell on your Spells of the Mark list at 1st or 2nd level for charges
 * equal to its level (consumption scaling); DDB's parse spent one charge whatever the level.
 */
export default class DragonmarkReservoir extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [spellOfTheMark("Cast a Spell of the Mark", 2, "While wearing the reservoir, cast a spell on your Spells of the Mark list at 1st or 2nd level")];
  }

}
