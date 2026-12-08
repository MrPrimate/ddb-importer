import { ACTOR } from "../../../../config/dictionary/actor/actor";
import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Aversion of Fire (the flesh golem, its reskins and named variants): "If the golem takes fire
 * damage, it has disadvantage on attack rolls and ability checks until the end of its next turn."
 * A special use on the golem applies the disadvantage when the damage lands, with each ability's
 * check, as the actor-level check mode is not read on monsters.
 */
export default class AversionOfFire extends _MonsterFeatureSupport {

  /** "If the golem takes fire damage, it has disadvantage on ...": the trigger, or null. */
  get trigger(): { sentence: string; damageType: string } | null {
    const trigger = /\btakes (\w+) damage, (?:it|he|she|they) (?:has|have) disadvantage on attack rolls and ability checks\b/i;
    const sentence = this.sentences(this.text).find((part) => trigger.test(part));
    if (!sentence) return null;
    const damageType = (/\btakes (\w+) damage\b/i).exec(sentence)![1].toLowerCase();
    return { sentence, damageType };
  }

  override get type(): IDDBActivityType | null {
    return this.trigger ? "utility" : null;
  }

  override get activity(): IDDBActivityData | null {
    const trigger = this.trigger;
    if (!trigger) return null;
    return {
      targetSelf: true,
      noTemplate: true,
      activationType: "special",
      activationCondition: `Takes ${trigger.damageType} damage`,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const trigger = this.trigger;
    if (!trigger) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const duration = DDBDescriptions.getDuration(trigger.sentence, false);
    return [
      {
        name: this.key,
        changes: [
          C.disadvantageAttackChange(),
          ...ACTOR.abilities.map((ability) => C.abilityCheckRollModeChange(ability.value, C.DISADVANTAGE)),
        ],
        options: {
          transfer: false,
          durationSeconds: duration.seconds,
          expiry: duration.expiry,
          description: `<p>${trigger.sentence}</p>`,
        },
      },
    ];
  }

}
