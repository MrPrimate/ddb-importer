import { ACTOR } from "../../../../config/dictionary/actor/actor";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation } from "../../data/ActivityShapes";

/**
 * A failed Wisdom save curses the creature for 1 minute with Disadvantage on ability checks, attack
 * rolls and saving throws. The force damage is not the save's: the cursed creature takes it once per
 * turn when it fails one of those rolls, so it is its own special activity. The Disadvantage on the
 * save for a creature that damaged the hag, and the curse ending after three successes or when the
 * hag curses again, are by hand.
 */
export default class DestinyCurse extends _MonsterFeatureSupport {

  get cursed(): boolean {
    return (/\bdisadvantage on ability checks, attack rolls, and saving throws\b/i).test(this.text);
  }

  get failSentence(): string {
    return this.sentences(this.text).find((sentence) => (/\bfails one of those d20 rolls\b/i).test(sentence)) ?? "";
  }

  override get activity(): IDDBActivityData | null {
    return this.cursed ? { primaryOnly: true, removeDamageParts: true } : null;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const sentence = this.failSentence;
    const damageParts = this.cursed ? this.damageTokens(sentence).map((token) => token.part) : [];
    if (damageParts.length === 0) return [];
    return [
      this.extra("Curse Damage", "ddbDestinyDmg001", "damage", {
        generateDamage: true,
        damageParts,
        activationOverride: specialActivation(sentence),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.cursed) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Destiny Curse: Cursed",
        statuses: ["Cursed"],
        activityTypesMatch: ["save"],
        changes: [
          // per-ability keys: the actor-level modes are lost on actors without stored roll data
          ...ACTOR.abilities.map((ability) => C.disadvantageAbilityCheckChange(ability.value)),
          ...ACTOR.abilities.map((ability) => C.disadvantageAbilitySaveChange(ability.value)),
          C.disadvantageAttackChange(),
        ],
        options: {
          durationSeconds: this.seconds(this.text) ?? 60,
          description: "Disadvantage on ability checks, attack rolls and saving throws. Once per turn, failing one of those rolls deals the curse's force damage. Ends after 1 minute, after three successes on those rolls, or when the hag curses again.",
        },
      },
    ];
  }

}
