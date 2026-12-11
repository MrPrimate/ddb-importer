import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses, setItemCastCharges, setItemCastDetails } from "./_ItemActivities";
import { bonusActivation } from "../data/ActivityShapes";

/**
 * Throne's Command weapons (The Book of Many Things), the root and every weapon (the " of Throne's
 * Command" hint; the Hoopak keeps its own enricher, which takes the charges and casts from here): +1
 * and Intimidation and Persuasion proficiency (DDB's), and 5 charges (1d4 at dawn) to cast, as a bonus
 * action at DC 16: command (1), zone of truth (2), compulsion (4), banishment (4) or dominate person (5).
 */
export default class ThronesCommand extends DDBEnricherData {

  static SPELLS: Record<string, number> = {
    "Command": 1,
    "Zone of Truth": 2,
    "Compulsion": 4,
    "Banishment": 4,
    "Dominate Person": 5,
  };

  /** The 5 charges, recovering 1d4 at dawn; shared with the Hoopak of Throne's Command. */
  static uses(enricher: DDBEnricherData): IDDBOverrideData {
    return itemUses(enricher, "5", [{ period: "dawn", type: "formula", formula: "1d4" }]);
  }

  /** The casts, DDB's item spells or the ones read from the description: their charges, a bonus action, DC 16. */
  static setCasts(data: { system?: { activities?: Record<string, I5eActivity> } }): void {
    setItemCastCharges(data, Object.entries(ThronesCommand.SPELLS).map(([spell, charges]) => ({ spell, charges, dc: 16 })));
    const bonus = { activation: bonusActivation(), dc: 16 } as const;
    setItemCastDetails(data, Object.fromEntries(Object.keys(ThronesCommand.SPELLS).map((spell) => [spell, bonus])));
  }

  /** The 5 charges: DDB's root record carries none. */
  override get override(): IDDBOverrideData {
    return ThronesCommand.uses(this);
  }

  override async cleanup(): Promise<void> {
    ThronesCommand.setCasts(this.data);
  }

}
