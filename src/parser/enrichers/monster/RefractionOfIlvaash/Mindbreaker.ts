import { ACTOR } from "../../../../config/dictionary/actor/actor";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * One creature within range has Disadvantage on ability checks, attack rolls and saving throws
 * until the end of its next turn. DDB merges the Projected Claw option into this text.
 */
export default class Mindbreaker extends _MonsterFeatureSupport {

  get applies(): boolean {
    return (/\bdisadvantage on all ability checks, attack rolls, and saving throws until the end of the target's next turn\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    const range = (/\btargets a creature within (\d+) feet\b/i).exec(this.text)?.[1];
    if (!this.applies || !range) return null;
    return { targetType: "creature", targetCount: "1", noTemplate: true, rangeValue: Number(range), rangeType: "ft", overrideRange: true };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Mindbreaker",
        activityTypesMatch: ["utility"],
        changes: [
          // per-ability keys: the actor-level modes are lost on actors without stored roll data
          ...ACTOR.abilities.map((ability) => C.disadvantageAbilityCheckChange(ability.value)),
          ...ACTOR.abilities.map((ability) => C.disadvantageAbilitySaveChange(ability.value)),
          C.disadvantageAttackChange(),
        ],
        options: {
          expiry: "targetEnd",
          description: "Disadvantage on ability checks, attack rolls and saving throws until the end of its next turn.",
        },
      },
    ];
  }

}
