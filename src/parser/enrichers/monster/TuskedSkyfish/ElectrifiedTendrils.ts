import HeatedBody from "../Generic/HeatedBody";
import { feetRange, specialActivation } from "../../data/ActivityShapes";

/**
 * Electrified Tendrils: the touch or melee hit is Heated Body's wording, which the parser rolled
 * together with the second sentence's damage. That second 1d6 lands on a creature starting its
 * turn beneath the hovering skyfish within 15 feet of it, so it is a roll of its own.
 */
export default class ElectrifiedTendrils extends HeatedBody {

  get sentenceParts(): I5eDamagePart[][] {
    return this.sentences(this.text).map((sentence) => this.damageTokens(sentence).map((token) => token.part));
  }

  override get activity(): IDDBActivityData | null {
    const touch = super.activity;
    const [first] = this.sentenceParts;
    if (!touch || !first || first.length === 0) return null;
    return { ...touch, primaryOnly: true, removeDamageParts: true, damageParts: first };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.activity) return [];
    const beneath = this.sentences(this.text).find((sentence) => (/\bstarts its turn beneath\b/i).test(sentence));
    const damageParts = beneath ? this.damageTokens(beneath).map((token) => token.part) : [];
    if (damageParts.length === 0) return [];
    return [
      this.extra("Beneath the Skyfish", "ddbTendrilsUnder", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation("A creature starts its turn beneath the hovering skyfish, within 15 feet of it."),
        rangeOverride: feetRange(15),
      }),
    ];
  }

}
