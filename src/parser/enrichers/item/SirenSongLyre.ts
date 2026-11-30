import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Siren Song Lyre (Mythic Odysseys of Theros): an action playing it casts animal friendship,
 * charm person, enthrall or suggestion (save DC 13), each once per dawn. A live munch ships the
 * casts; the capture has none, so they are built here. The parsed utility did nothing.
 */
export default class SirenSongLyre extends DDBEnricherData {

  static SPELLS = ["Animal Friendship", "Charm Person", "Enthrall", "Suggestion"];

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return SirenSongLyre.SPELLS
      .filter((spell) => !shipped.includes(spell))
      .map((spell) => itemCast(spell, { dc: 13, perPeriod: "dawn" }));
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastUses(data, { limited: SirenSongLyre.SPELLS, period: "dawn" });
    setItemCastDetails(data, Object.fromEntries(SirenSongLyre.SPELLS.map((spell) => [
      spell,
      { dc: 13, activation: { type: "action", value: 1, condition: "Play the lyre" } },
    ])));
  }

  // each spell's dawn use is its own; a re-import keeps what was spent
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

}
