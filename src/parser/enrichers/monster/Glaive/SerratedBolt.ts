import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * The bolt lodges, slowing the target, only when the attack had Advantage, so the slow belongs to
 * a Lodged Bolt use rather than every hit. Its slashing damage is dealt when the lodged bolt is
 * pulled out, not on the hit, so the attack keeps only its piercing and the removal is its own
 * roll. One bolt at a time per target is by hand.
 */
export default class SerratedBolt extends _MonsterFeatureSupport {

  get removalParts(): I5eDamagePart[] {
    const sentence = this.sentences(this.text).find((s) => (/\bwhen the bolt is removed from a creature, that creature takes\b/i).test(s)) ?? "";
    return this.damageTokens(sentence).map((token) => token.part);
  }

  /** The feet of speed lost, read from the sentence that lodges the bolt on an attack with Advantage. */
  get slow(): string | null {
    const sentence = this.sentences(this.text).find((s) => (/\badvantage\b/i).test(s) && (/\bspeed is reduced by \d+ feet\b/i).test(s)) ?? "";
    return (/\bspeed is reduced by (\d+) feet\b/i).exec(sentence)?.[1] ?? null;
  }

  override get activity(): IDDBActivityData | null {
    if (this.removalParts.length === 0) return null;
    return { primaryOnly: true, removeDamageParts: true };
  }

  override get clearAutoEffects(): boolean {
    return this.slow !== null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    if (this.slow) {
      const lodge = this.extra("Lodged Bolt", "ddbSerratedLodge", "utility", {
        activationOverride: specialActivation("If the attack had Advantage and hit"),
      });
      // extra() keeps secondary uses effect-free; this one exists to carry the slow
      lodge.overrides = { ...lodge.overrides, noeffect: false };
      activities.push(lodge);
    }
    const damageParts = this.removalParts;
    if (damageParts.length > 0) {
      activities.push(this.extra("Remove Bolt", "ddbSerratedRemov", "damage", {
        generateDamage: true,
        damageParts,
        // pulling the bolt out is no hit, so it never rolls critical damage
        allowCritical: false,
        activationOverride: specialActivation("When a lodged serrated bolt is removed from the creature"),
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const slow = this.slow;
    if (!slow) return [];
    return [
      {
        name: "Serrated Bolt: Lodged",
        activityMatch: "Lodged Bolt",
        changes: [_MonsterFeatureSupport.ChangeHelper.movementBonusChange(`-${slow}`)],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: `<p>Speed reduced by ${slow} feet until the serrated bolt is removed.</p>`,
        },
      },
    ];
  }

}
