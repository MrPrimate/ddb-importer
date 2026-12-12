import DDBEnricherData from "../data/DDBEnricherData";
import { setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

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
        range: feetRange("120"),
        duration: instantDuration(),
        attack: attackPatch({ ability: "dex", type: "ranged", classification: "spell" }),
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "force" })] }),
      },
    };
  }

  /** The cast, DDB's item spell or the one read from the description: once per dawn at 3rd level, DC 15. */
  override async cleanup(): Promise<void> {
    setItemCastUses(this.data, { limited: [CardSharpsDeck.SPELL] });
    setItemCastDetails(this.data, { [CardSharpsDeck.SPELL]: { dc: 15, level: 3, activation: actionActivation("Shuffle the deck") } });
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
