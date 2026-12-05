import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Improved Defender (Battle Smith, level 15). Improved Jolt is Arcane Jolt's own scaling. The benefits
 * to the defender belong to the defender, so the Steel Defender feature carries them: the 2014 +2 to
 * Armor Class as a summon effect, and Improved Deflection as a Force damage activity its Defender
 * Benefits enchantment adds to the defender's Deflect Attack. DDB's 2024 Improved Deflection activity
 * on the artificer is not built.
 */
export default class ImprovedDefender extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get override(): IDDBOverrideData {
    return {
      descriptionSuffix: `
<section class="secret ddbSecret" id="secret-ddbImprovedDefender">
<p><strong>Implementation Details</strong></p>
<p>Improved Jolt is applied by Arcane Jolt. ${this.is2014 ? "The +2 bonus to Armor Class is applied to your defender by the summon activity on Steel Defender, and " : ""}Improved Deflection is added to your defender by the Defender Benefits enchantment on Steel Defender: enchant the defender's Deflect Attack.</p>
</section>`,
    };
  }

}
