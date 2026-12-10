import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * A trait giving the monster Advantage on every ability check and saving throw ("The fist of Bane
 * has advantage on all ability checks and saving throws made during combat"), as a passive effect.
 * "During combat" is left to the effect's description, as nearly every roll it matters for is made
 * in combat. A trait limiting the rolls ("made to avoid or end the grappled condition", "against
 * being charmed") keeps the parser's output.
 */
export default class CheckSaveAdvantage extends _MonsterFeatureSupport {

  get advantage(): { combatOnly: boolean } | null {
    const match = (/\bhas advantage on (?:all )?ability checks and saving throws\b(?<rest>[^.]*)/i).exec(this.text);
    if (!match?.groups) return null;
    const rest = match.groups.rest.trim();
    if (rest && !(/^made during combat$/i).test(rest)) return null;
    return { combatOnly: rest !== "" };
  }

  override get type(): IDDBActivityType | null {
    return this.advantage ? "none" : null;
  }

  override get effects(): IDDBEffectHint[] {
    const advantage = this.advantage;
    if (!advantage) return [];
    return [
      {
        name: this.key,
        options: {
          transfer: true,
          description: advantage.combatOnly
            ? "Advantage on ability checks and saving throws made during combat. Disable this effect outside combat."
            : "Advantage on ability checks and saving throws.",
        },
        changes: [
          _MonsterFeatureSupport.ChangeHelper.ruleAdvantageChange("check"),
          _MonsterFeatureSupport.ChangeHelper.ruleAdvantageChange("save"),
        ],
      },
    ];
  }

}
