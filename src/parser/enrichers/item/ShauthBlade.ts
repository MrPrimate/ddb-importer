import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Shauth Blade and Shauth Lash (Abomination Vaults): a Critical Hit against a creature that isn't a
 * Construct or Undead deals an extra 1d4 (blade) or 1d6 (lash) slashing, not doubled: the attack's
 * extra critical damage, which dnd5e adds once. Against a Construct or Undead it is removed by hand.
 */
export default class ShauthBlade extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    const die = (/Lash/).test(this.ddbParser?.originalName ?? this.data.name) ? "1d6" : "1d4";
    return {
      data: { damage: { critical: { bonus: `${die}[slashing]` } } },
    };
  }

}
