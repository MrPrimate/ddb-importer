import Adhesive from "../Generic/Adhesive";

/**
 * Adhesive, with acid damage at the end of each of the thorn slinger's turns to anything it holds.
 */
export default class AdhesiveBlossoms extends Adhesive {

  get acidSentence(): string | null {
    return (/[^.]*\bAt the end of each of [^.]+? turns, anything grappled by it takes \d+ \(\d+d\d+\) \w+ damage\./i).exec(this.text)?.[0].trim() ?? null;
  }

  override get keepParsedActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.acidSentence;
    if (!sentence) return [];
    const damageParts = this.damageTokens(sentence).map((token) => token.part);
    if (damageParts.length === 0) return [];
    return [
      this.extra("Grappled Damage", "ddbAdhesiveAcid1", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: { type: "turnEnd", value: null, condition: sentence },
        // every creature it holds takes the damage
        targetOverride: { affects: { type: "creature", count: "", choice: false }, template: { type: "" } },
        rangeOverride: { units: "self" },
      }),
    ];
  }

}
