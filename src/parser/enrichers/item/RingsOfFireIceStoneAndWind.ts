import DDBEnricherData from "../data/DDBEnricherData";
import { dropCastFallbacks, ownUseCastFallbacks, setItemCastDetails } from "./_ItemActivities";

/**
 * Rings of Fire, Ice, Stone, and Wind (The Griffon's Saddlebag: Book One), and the four single rings:
 * once per dawn (DDB's per-cast use) each casts its elemental wall at its own save DC: wall of fire (15),
 * wall of ice (16), wall of stone (15) or wind wall (13). The wall fills a stationary 10-foot Emanation
 * around you, its height and thickness set per ring (the cast's condition, with a self range; the wall
 * spells' own areas are placed by hand). A Cast X utility on its own dawn use stands in for each wall
 * whose spell is missing.
 */
export default class RingsOfFireIceStoneAndWind extends DDBEnricherData {

  static WALLS: Record<string, { dc: number; shape: string }> = {
    "Wall of Fire": { dc: 15, shape: "20 feet high and 1 foot thick (use the spell's ring shape, 10 feet)" },
    "Wall of Ice": { dc: 16, shape: "10 feet high and 1 foot thick" },
    "Wall of Stone": { dc: 15, shape: "10 feet high and 6 inches thick" },
    "Wind Wall": { dc: 13, shape: "15 feet high and 1 foot thick" },
  };

  static RINGS: Record<string, string> = { Fire: "Wall of Fire", Ice: "Wall of Ice", Stone: "Wall of Stone", Wind: "Wind Wall" };

  /** The walls this record casts: a single ring its own, the set all four. */
  get walls(): string[] {
    const ring = (/^Ring of (\w+)$/).exec(this.ddbParser?.originalName ?? this.name ?? "")?.[1];
    return ring && RingsOfFireIceStoneAndWind.RINGS[ring] ? [RingsOfFireIceStoneAndWind.RINGS[ring]] : Object.keys(RingsOfFireIceStoneAndWind.WALLS);
  }

  static condition(spell: string): string {
    return `The wall appears in a stationary 10-foot Emanation originating from you, ${RingsOfFireIceStoneAndWind.WALLS[spell].shape}`;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ownUseCastFallbacks(this.walls.map((spell) => ({
      spell,
      dc: RingsOfFireIceStoneAndWind.WALLS[spell].dc,
      activation: { type: "action", value: 1, condition: RingsOfFireIceStoneAndWind.condition(spell) },
    })));
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, Object.fromEntries(Object.entries(RingsOfFireIceStoneAndWind.WALLS).map(([spell, wall]) => [spell, {
      dc: wall.dc,
      activation: { type: "action", value: 1, condition: RingsOfFireIceStoneAndWind.condition(spell) },
      // the wall spells' own activities override their targets, so only the range reaches them
      range: { value: "", units: "self" },
    }])));
    dropCastFallbacks(this, this.walls);
  }

}
