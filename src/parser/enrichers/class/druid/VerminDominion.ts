import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Vermin Dominion (Circle of Vermin, D&D Beyond Drops December 2026). Biting Assault (a Strength
 * save against the spell save DC or Prone when the swarm familiar's Biting Menace deals damage)
 * belongs to the swarm, so Vermin Companions' Swarm Benefits enchantment gives the swarm a Biting
 * Menace carrying the save from level 14, and this feature builds no activity. Swarm Defense is
 * DDB's lone option, and its resistance modifiers would apply all the time; the resistance only
 * holds while Vermin Protectors is active, so the option is not built, its modifiers are refused,
 * and VerminProtectors carries the resistance on the effect its Emanation applies from level 14.
 */
export default class VerminDominion extends DDBEnricherData {

  override get noChoiceBuild(): boolean {
    return true;
  }

  override get noSuppressedChoiceModifiers(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbVerminDominion">
<p><strong>Implementation Details</strong></p>
<p>Biting Assault is part of your swarm familiar's Biting Menace, added by the Swarm Benefits enchantment on Vermin Companions. Swarm Defense's Resistances are applied by the effect of Manifest Vermin Protectors on Vermin Protectors.</p>
</section>`,
    };
  }

}
