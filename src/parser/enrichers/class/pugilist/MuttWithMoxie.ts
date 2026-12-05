import Generic from "../Generic";

/**
 * Mutt with Moxie (Dog & Hound). The hound shares the benefits of the Moxie abilities. Brace Up's
 * Temporary Hit Points are the same number for the hound, so they are applied from Brace Up's own
 * roll rather than a second activity that would roll a different amount; One-Two Punch and Stick
 * and Move only let the hound act (its Bite, or Dash, Disengage or Help), which needs no activity.
 */
export default class MuttWithMoxie extends Generic {

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbMuttWithMoxie">
<p><strong>Implementation Details</strong></p>
<p>When you use Brace Up, apply its Temporary Hit Points from the chat card to your hound's token as well as your own: the hound gains the same number. One-Two Punch and Stick and Move need no extra activity: the hound uses its own Bite or takes the Dash, Disengage or Help action.</p>
</section>`,
    };
  }

}
