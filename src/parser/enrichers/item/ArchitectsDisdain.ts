import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, itemCast, offMidiHitPath, setItemCastDetails } from "./_ItemActivities";

/**
 * Architect's Disdain (The Griffon's Saddlebag: Book One): a +2 adamantine war pick (DDB's bonus) whose
 * hits on objects and structures are Critical Hits (by hand). Hitting a magically created object or
 * structure lets it dispel it as dispel magic (level 6 version), failing against level 7+ magic, once
 * per dawn (a cast on DDB's dawn use, a fallback for a missing spell).
 */
export default class ArchitectsDisdain extends WeaponProperties {

  static CONDITION = "You hit a magically created object or structure with the war pick: dispel it. It fails if the magic was cast with a level 7+ spell slot, and only a successful dispel spends the use (restore it by hand after a failure)";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [
      itemCast("Dispel Magic", { charges: 1, level: 6 }),
      ...castFallbacks([{ spell: "Dispel Magic", charges: 1, activationType: "special", condition: ArchitectsDisdain.CONDITION }])
        .map(offMidiHitPath),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Dispel Magic": { activation: { type: "special", value: null, condition: ArchitectsDisdain.CONDITION } },
    });
    dropCastFallbacks(this, ["Dispel Magic"]);
  }

}
