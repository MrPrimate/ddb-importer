import Generic from "../Generic";

/**
 * Perfected Bond (Drakewarden, level 15). Reflexive Resistance is DDB's own action and is kept as
 * Generic builds it. Empowered Bite and Large Drake are the drake's, applied by the Drake Companion
 * summon from level 15.
 */
export default class PerfectedBond extends Generic {

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbPerfectedBond">
<p><strong>Implementation Details</strong></p>
<p>Empowered Bite's extra damage and the drake's Large size are applied to it by the summon activity on Drake Companion.</p>
</section>`,
    };
  }

}
