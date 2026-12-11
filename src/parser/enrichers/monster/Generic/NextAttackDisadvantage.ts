import DDBDescriptions from "../../../lib/DDBDescriptions";
import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * "the target has Disadvantage on the next attack roll it makes before the end of its next turn" (the
 * ettin's Morningstar, the fire giant's Hammer Throw, the desert cat's Claw after its save): one
 * Disadvantage on the target's next attack, on the save when the feature has one (a failed save
 * applies it), else on the hit. Resolved by text, as the rider sits on weapons and taunts under many
 * names. Vicious Mockery keeps its own generic; a list of options to pick from ("one of the
 * following") and a Disadvantage on more than attack rolls are left to the parser.
 */
export default class NextAttackDisadvantage extends _MonsterFeatureSupport {

  // "the next attack roll it makes before", or "its (their) next attack roll (made) before"
  static MATCH = /\b(?:has|have) Disadvantage on (?:the next attack roll it makes|(?:its|their) next attack roll(?: made)?) (?:before|until) (?:the (?:start|end|beginning) of )?[^.,;:]{1,40}? next turn\b/i;

  static matches(name: string, text: string): boolean {
    if ((/\bVicious Mockery\b/i).test(name)) return false;
    if ((/\bone of the following\b/i).test(text)) return false;
    return NextAttackDisadvantage.MATCH.test(text);
  }

  /**
   * The parser-built activity types the effect rides on: a failed save first, then the hit, else the
   * damage or utility a taunt or a move builds. Read from the parser, as the effect hints are taken
   * before the activities exist.
   */
  get linkTypes(): IDDBActivityType[] {
    const T = _MonsterFeatureSupport.ACTIVITY_TYPES;
    if (this.parser.isSave) return [T.SAVE];
    if (this.parser.isAttack) return [T.ATTACK];
    return [T.DAMAGE, T.UTILITY];
  }

  // "before Lazav's next turn" names no edge: the effect ends as Lazav's turn begins
  get expiry(): T5eEffectExpiry {
    const clause = this.text.match(NextAttackDisadvantage.MATCH)?.[0] ?? "";
    const reading = clause.replace(/\b(?:before|until) (?!the (?:start|end|beginning) of )/i, "until the start of ")
      .replace(/\bbefore the\b/i, "until the");
    return DDBDescriptions.nextTurnExpiry(reading)?.expiry ?? "sourceStart";
  }

  override get effects(): IDDBEffectHint[] {
    if (!NextAttackDisadvantage.matches(this.name, this.text)) return [];
    return [
      {
        name: `${this.key}: Disadvantage`,
        activityTypesMatch: this.linkTypes,
        options: {
          expiry: this.expiry,
          description: "Disadvantage on the next attack roll. Without DAE or AC5e the effect lasts for every attack until it expires.",
        },
        // midi-qol (reading DAE's 1Attack) and AC5e each end the effect after the one attack; the native expiry is the ceiling
        daeSpecialDurations: ["1Attack"],
        changes: [
          _MonsterFeatureSupport.ChangeHelper.ruleDisadvantageChange("attack"),
        ],
        ac5eChanges: [
          _MonsterFeatureSupport.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.disadvantage"),
        ],
      },
    ];
  }

}
