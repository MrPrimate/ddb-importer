import { DICTIONARY } from "../../../../config/_module";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A bard's or skirmisher's taunt: a Charisma or Wisdom save, and on a failure "disadvantage on
 * ability checks, attack rolls, and saving throws until the start of the bard's next turn" (or on
 * attack rolls alone, "until the end of its next turn"). The effect carries the disadvantage the
 * text names, ending on the turn edge it names. "Can use a bonus action" makes it a Bonus Action:
 * the parser reads the 2014 wording as a special activation.
 */
export default class Taunt extends _MonsterFeatureSupport {

  get failure(): { checks: boolean; attacks: boolean; saves: boolean; expiry: T5eEffectExpiry | null } | null {
    const scope = (/\bdisadvantage on ([^.]*?)\buntil the (start|end) of (?:the )?([\w-]+(?:'s)?) next turn\b/i).exec(this.text);
    if (!scope) return null;
    const self = scope[3].toLowerCase() === "its" || scope[3].toLowerCase() === "their";
    const expiry = scope[2].toLowerCase() === "start"
      ? (self ? "targetStart" : "sourceStart")
      : (self ? "targetEnd" : "sourceEnd");
    return {
      checks: (/\bability checks\b/i).test(scope[1]),
      attacks: (/\battack rolls\b/i).test(scope[1]),
      saves: (/\bsaving throws\b/i).test(scope[1]),
      expiry,
    };
  }

  override get activity(): IDDBActivityData | null {
    if (!(/\b(?:can )?use a bonus action\b/i).test(this.text)) return null;
    return { activationType: "bonus", overrideActivation: true };
  }

  override get effects(): IDDBEffectHint[] {
    const failure = this.failure;
    if (!failure || !(failure.checks || failure.attacks || failure.saves)) return [];
    return [
      {
        name: "Taunted",
        changes: [
          ...(failure.attacks ? [Taunt.ChangeHelper.ruleDisadvantageChange("attack")] : []),
          ...DICTIONARY.actor.abilities.flatMap((a) => [
            ...(failure.checks ? [Taunt.ChangeHelper.disadvantageAbilityCheckChange(a.value)] : []),
            ...(failure.saves ? [Taunt.ChangeHelper.disadvantageAbilitySaveChange(a.value)] : []),
          ]),
        ],
        options: {
          expiry: failure.expiry,
          transfer: false,
          showIcon: 2,
        },
      },
    ];
  }

}
