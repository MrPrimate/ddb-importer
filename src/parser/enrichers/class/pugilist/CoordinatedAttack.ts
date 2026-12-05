import Generic from "../Generic";

/**
 * Coordinated Attack (Dog & Hound). The hound's Force damage option is the hound's, so the Hound
 * Benefits enchantment on Brawler's Best Friend adds Force to its attacks; DDB's reminders here are
 * kept as the Generic fallback builds them.
 */
export default class CoordinatedAttack extends Generic {

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbCoordinatedAttack">
<p><strong>Implementation Details</strong></p>
<p>The hound's Force damage option is added by the Hound Benefits enchantment on Brawler's Best Friend: enchant the hound's Bite after summoning it.</p>
</section>`,
    };
  }

}
