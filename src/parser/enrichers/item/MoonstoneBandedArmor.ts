import DDBEnricherData from "../data/DDBEnricherData";
import { optinSaveAdvantage } from "./_ItemActivities";

/**
 * Moonstone Banded Armor (Book of Ebon Tides), every armor record: Advantage on saving throws against
 * spells and effects involving radiant, cold or necrotic damage, an AC5e opt-in on every save, and
 * without AC5e a disabled transfer effect to enable for a qualifying save.
 */
export default class MoonstoneBandedArmor extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return optinSaveAdvantage(
      "Moonstone Banded Armor: Moonlight Ward",
      "Save against a spell or effect involving radiant, cold, or necrotic damage",
      "Advantage on saving throws against spells and effects involving radiant, cold, or necrotic damage.",
    );
  }

}
