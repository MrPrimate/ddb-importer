import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";

/**
 * Niko's Mace: 6 charges, 1d6 back at dawn (DDB's), and 1 charge casts Summon Celestial with a +9
 * spell attack bonus, which the cast (DDB's item spell or the one read from the description) lacks
 * until set here. A spell missing from the compendium leaves a "Cast Summon Celestial" utility spending the
 * charge in its place.
 */
export default class NikosMace extends DDBEnricherData {

  static SPELL = "Summon Celestial";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return castFallbacks([{ spell: NikosMace.SPELL, charges: 1, condition: "+9 to hit with its spell attacks" }]);
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, [NikosMace.SPELL]);
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, [{ spell: NikosMace.SPELL, charges: 1 }]);
    setItemCastDetails(data, { [NikosMace.SPELL]: { attack: 9 } });
  }

}
