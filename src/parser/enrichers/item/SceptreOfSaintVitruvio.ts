import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, itemUses, setItemCastCharges, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Sceptre of Saint Vitruvio, a Relic of Saint Vitruvio (Dungeons of Drakkenheim): a +2 quarterstaff
 * (DDB's) with 10 charges regaining 1d6 + 4 at dawn (DDB's); an action and charges cast guiding
 * bolt (1), flaming sphere (2) or flame strike (5) with your spell save DC. The relics' heal for a
 * bearer of three is left to the description.
 */
export default class SceptreOfSaintVitruvio extends DDBEnricherData {

  // the relics' heal for a bearer of three is left to the description
  override get noDescriptionSpells(): boolean {
    return true;
  }

  static CASTS = [
    { spell: "Guiding Bolt", charges: 1 },
    { spell: "Flaming Sphere", charges: 2 },
    { spell: "Flame Strike", charges: 5 },
  ];

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shipped = shippedItemSpellNames(this);
    return [
      ...castFallbacks(SceptreOfSaintVitruvio.CASTS.map((cast) => ({ ...cast, condition: "While holding the sceptre" }))),
      ...SceptreOfSaintVitruvio.CASTS.filter((cast) => !shipped.includes(cast.spell)).map((cast) => itemCast(cast.spell, { charges: cast.charges })),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastCharges(this.data, SceptreOfSaintVitruvio.CASTS);
    dropCastFallbacks(this, SceptreOfSaintVitruvio.CASTS.map((cast) => cast.spell));
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "10", [{ period: "dawn", type: "formula", formula: "1d6 + 4" }]);
  }

}
