import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, setItemCastUses, shippedItemSpellNames } from "./_ItemActivities";

/**
 * Card Sharp's Deck (The Book of Many Things): Deadly Deal, an action: a ranged spell attack with
 * Dexterity, 120 feet, 1d8 force (the parse made a bare damage roll). Spray of Cards: the spell at 3rd
 * level (DC 15) once per dawn.
 */
export default class CardSharpsDeck extends DDBEnricherData {

  static SPELL = "Spray of Cards";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.ATTACK,
      name: "Deadly Deal",
      activationType: "action",
      activationCondition: "While holding the deck: throw a spectral card",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        range: { value: "120", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        attack: { ability: "dex", type: { value: "ranged", classification: "spell" } },
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "force" })] },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return shippedItemSpellNames(this).includes(CardSharpsDeck.SPELL) ? [] : [itemCast(CardSharpsDeck.SPELL, { perPeriod: "dawn", dc: 15, level: 3 })];
  }

  /** The cast, built or shipped: once per dawn at 3rd level, DC 15. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [CardSharpsDeck.SPELL] });
    setItemCastDetails(this.data, { [CardSharpsDeck.SPELL]: { dc: 15, level: 3, activation: { type: "action", value: 1, condition: "Shuffle the deck" } } });
  }

  /** A trinket's proficiency (0) would drop the proficiency bonus from Deadly Deal's spell attack. */
  override get override(): IDDBOverrideData {
    return {
      retainActivityUseSpent: true,
      func: ({ enricher }) => {
        foundry.utils.setProperty(enricher.data, "system.proficient", 1);
      },
    };
  }

}
