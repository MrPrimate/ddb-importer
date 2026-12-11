import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation } from "../data/ActivityShapes";

/**
 * Siren Song Lyre (Mythic Odysseys of Theros): an action playing it casts animal friendship,
 * charm person, enthrall or suggestion (save DC 13), each once per dawn: DDB's item spells or the
 * ones read from the description. The parsed utility did nothing.
 */
export default class SirenSongLyre extends DDBEnricherData {

  static SPELLS = ["Animal Friendship", "Charm Person", "Enthrall", "Suggestion"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: SirenSongLyre.SPELLS, period: "dawn" });
    setItemCastDetails(data, Object.fromEntries(SirenSongLyre.SPELLS.map((spell) => [
      spell,
      { dc: 13, activation: actionActivation("Play the lyre") },
    ])));
  }

  // each spell's dawn use is its own; a re-import keeps what was spent
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
