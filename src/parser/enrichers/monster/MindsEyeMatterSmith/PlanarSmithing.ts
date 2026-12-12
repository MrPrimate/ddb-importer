import { bonusActivation, selfRange, selfTarget, specialActivation } from "../../data/ActivityShapes";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * Two options the matter smith picks (or rolls for). Chains is the parser's save, without the
 * shield's damage it also picked up. Magic Shield is a self effect granting +5 AC until the start
 * of the smith's next turn, and the force damage to the first creature that misses it with a melee
 * attack in that time is its own damage activity.
 */
export default class PlanarSmithing extends _MonsterFeatureSupport {

  static LABELS = ["Chains", "Magic Shield"];

  get chains(): string {
    return (this.optionText("Chains", PlanarSmithing.LABELS) ?? "").replace(/\s*\d+[–-]\d+:\s*$/, "");
  }

  get shield(): string {
    return this.optionText("Magic Shield", PlanarSmithing.LABELS) ?? "";
  }

  get acBonus(): string | null {
    return (/\bgrants the [\w ]+? a \+(\d+) bonus to its AC\b/i).exec(this.shield)?.[1] ?? null;
  }

  get retaliationSentence(): string {
    return this.sentences(this.shield).find((sentence) => (/\bmisses a melee attack roll against\b/i).test(sentence)) ?? "";
  }

  get applies(): boolean {
    return this.chains !== "" && this.acBonus !== null;
  }

  override get clearAutoEffects(): boolean {
    return this.applies;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.applies) return null;
    return { name: "Chains", removeDamageParts: true };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.applies) return [];
    const shield = this.extra("Magic Shield", "ddbPlanarShield1", "utility", {
      activationOverride: bonusActivation(),
      targetOverride: selfTarget(),
      rangeOverride: selfRange(),
    });
    shield.overrides = { ...shield.overrides, noeffect: false };
    const activities = [shield];
    const damageParts = this.damageTokens(this.retaliationSentence).map((token) => token.part);
    if (damageParts.length > 0) {
      activities.push(this.extra("Shield Retaliation", "ddbPlanarShield2", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation(
          "The first creature to miss the matter smith with a melee attack roll while the shield is conjured",
        ),
      }));
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.acBonus;
    if (!this.applies || !bonus) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Chains: Restrained",
        statuses: ["Restrained"],
        activityMatch: "Chains",
        options: {
          expiry: (/\buntil the end of its next turn\b/i).test(this.chains) ? "targetEnd" : null,
          description: `<p>${this.chains}</p>`,
        },
      },
      {
        name: "Magic Shield",
        activityMatch: "Magic Shield",
        changes: [C.unsignedAddChange(bonus, 20, "system.attributes.ac.bonus")],
        options: {
          expiry: (/\bdisappears at the start of the [\w ]+?'s next turn\b/i).test(this.shield) ? "turnStart" : null,
          description: `<p>${this.shield}</p>`,
        },
      },
    ];
  }

}
