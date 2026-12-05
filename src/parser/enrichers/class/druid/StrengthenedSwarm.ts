import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Strengthened Swarm (Circle of Vermin, D&D Beyond Drops December 2026). Its benefits belong to the
 * summoned swarm familiar, not the druid, and Vermin Companions carries them from level 6: Greater
 * Vigor as the summons' HP and AC bonuses, Scamper as an effect the summons apply to the swarm, and
 * Vile Bites as the Necrotic option of the Biting Menace its Swarm Benefits enchantment adds. DDB's
 * climb speed effect on the druid is dropped, leaving this feature as its description.
 */
export default class StrengthenedSwarm extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbStrengthenedSwarm">
<p><strong>Implementation Details</strong></p>
<p>These benefits are applied to your swarm familiar by Vermin Companions. Its Swarm Familiar summons add Greater Vigor's Hit Points and AC and Scamper's Climb Speed, and its Swarm Benefits enchantment gives the swarm's Biting Menace the Necrotic option (Vile Bites).</p>
</section>`,
    };
  }

}
