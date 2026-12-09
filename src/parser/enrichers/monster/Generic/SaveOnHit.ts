import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * "Hit: The target must make a DC 15 Constitution saving throw, taking 45 (10d8) poison damage on a
 * failed save, or half as much damage on a successful one" (the guardian naga's Spit Poison, the
 * sand lizard's Spit Venom): the hit deals no damage of its own, but the parser gives the attack the
 * save's damage as well, so a hit rolled both. The attack keeps no damage; the save beside it rolls
 * it. Resolved by text, as the wording sits on spits and stings under many names.
 */
export default class SaveOnHit extends _MonsterFeatureSupport {

  static MATCH = /\bHit: The target must make a DC \d+ \w+ saving throw, taking \d+ \(\d+d\d+/i;

  static matches(text: string): boolean {
    return SaveOnHit.MATCH.test(text);
  }

  override get activity(): IDDBActivityData | null {
    if (!SaveOnHit.matches(this.text)) return null;
    return { removeDamageParts: true, primaryOnly: true };
  }

}
