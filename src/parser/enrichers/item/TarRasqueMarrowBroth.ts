import _MagicalMeal from "./_MagicalMeal";

/**
 * Tar-rasque Marrow Broth (Heliana's Guide to Monster Hunting: Part 2), a magical meal: after you
 * take damage from a spell or other magical effect, your next hit within a minute deals 1d4 to 4d4
 * extra necrotic damage by rarity (an AC5e opt-in, as whether you are empowered is the table's call).
 * The heart, liver and spice benefits are described, from the record's own benefits.
 */
export default class TarRasqueMarrowBroth extends _MagicalMeal {

  meal = "Tar-rasque Marrow Broth";

  get benefits(): string {
    return this.recordBenefits;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get mealAc5eChanges(): IAC5eActiveEffectChangeData[] {
    const necrotic = this.tier({ uncommon: "1d4", rare: "2d4", "very rare": "3d4", legendary: "4d4" });
    return [this.damageBonus(`optin; bonus=${necrotic}[necrotic]; hasAttack; name=${this.meal}: Empowered; description=You took damage from a spell or other magical effect within the last minute, and this is your first hit since`)];
  }

}
