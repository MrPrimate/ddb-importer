import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Unyielding: a reaction that keeps the monster from being moved or knocked prone. The 2024
 * printing's outcome ("Failure: The ghoul lord is neither moved nor has the Prone condition")
 * names the condition it avoids, which the parser would otherwise apply, so the reaction keeps no
 * status effect. A Prone the text does not deny stays.
 */
export default class Unyielding extends _MonsterFeatureSupport {

  get deniesProne(): boolean {
    // "nor has the Prone condition", "can't be knocked prone", within one clause
    return (/\b(?:nor|not|can't|cannot|isn't|never)\b(?:(?!\b(?:and|but)\b)[^.,;]){0,25}\bprone\b/i).test(this.text);
  }

  override get clearAutoEffects(): boolean {
    return this.deniesProne;
  }

}
