import DDBEnricherData from "../data/DDBEnricherData";
import WeaponProperties from "./_WeaponProperties";
import { castFallbacks, dropCastFallbacks, offMidiHitPath, weaponStrike } from "./_ItemActivities";

/**
 * Direstone Dwarven Pick (The Griffon's Saddlebag: Book One): a +2 war pick (DDB's bonus). Creatures and
 * objects made of stone take an extra 1d8 piercing damage from its hits (Stonebreaker, hidden until
 * attuned, in place of DDB's restricted attack). 3 charges, 1d3 back at dawn (DDB's): a charge casts
 * meld into stone or stone shape (DDB's casts).
 */
export default class DirestoneDwarvenPick extends WeaponProperties {

  get itemActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [weaponStrike("Stonebreaker", {
      parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, type: "piercing" })],
      condition: "Against a creature or object made of stone",
      requireMagic: true,
    })];
  }

  // fallbacks for DDB's casts, dropped in cleanup when the spell links
  get castFallbackActivities(): IDDBAdditionalActivity[] {
    return castFallbacks([{ spell: "Meld into Stone", charges: 1 }, { spell: "Stone Shape", charges: 1 }])
      .map(offMidiHitPath);
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.stopDefaultActivity) return [];
    return [...this.itemActivities, ...this.castFallbackActivities];
  }

  override async cleanup(): Promise<void> {
    dropCastFallbacks(this, ["Meld into Stone", "Stone Shape"]);
  }

}
