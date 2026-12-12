import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Damage whose type is rolled from a list: "28 (8d6) damage (roll 1d4 to determine damage type:
 * 1-Acid; 2-Fire; 3-Lightning; 4-Thunder)", "Hit: 7 (2d6) damage. Roll a d4 to determine the damage
 * type: 1, acid; 2, cold; 3, fire; 4, lightning." The parser builds those dice with no type, so the
 * untyped part (and an untyped weapon base) takes the listed types in the text's order, one picked
 * when rolling. Rolling the die for it is by hand.
 */
export default class RolledDamageType extends _MonsterFeatureSupport {

  static readonly IN_PARENS = /\((\d+d\d+)(?:\s*[+-]\s*\d+)?\) damage \(roll (?:a |1)?d\d+ to determine (?:the )?damage type: ([^)]+)\)/i;

  static readonly NEXT_SENTENCE = /\((\d+d\d+)(?:\s*[+-]\s*\d+)?\) damage(?: on a hit)?\. Roll (?:a |1)?d\d+ to determine (?:the )?damage type: (.+?)(?:\.(?=\s|$)|$)/i;

  /** The rolled dice ("8d6") and the listed damage types in the order the text gives them. */
  static rolled(text: string): { dice: string; types: string[] } | null {
    const match = RolledDamageType.IN_PARENS.exec(text) ?? RolledDamageType.NEXT_SENTENCE.exec(text);
    if (!match) return null;
    const listed = match[2].toLowerCase();
    const position = (type: string) => listed.search(new RegExp(`\\b${type}\\b`));
    const types = _MonsterFeatureSupport.allDamageTypes()
      .filter((type) => position(type) !== -1)
      .sort((a, b) => position(a) - position(b));
    return types.length > 1 ? { dice: match[1], types } : null;
  }

  static matches(text: string): boolean {
    return RolledDamageType.rolled(text) !== null;
  }

  override async cleanup(): Promise<void> {
    const rolled = RolledDamageType.rolled(this.text);
    if (!rolled) return;
    const [number, denomination] = rolled.dice.split("d").map(Number);
    const typeIfRolled = (part: I5eDamagePart | undefined | null) => {
      if (!part || part.number !== number || part.denomination !== denomination) return;
      if ((part.types?.length ?? 0) > 0) return;
      part.types = rolled.types as I5eDamageType[];
    };
    typeIfRolled(this.document.system.damage?.base);
    for (const activity of this.activities) {
      for (const part of (activity as { damage?: { parts?: I5eDamagePart[] } }).damage?.parts ?? []) {
        typeIfRolled(part);
      }
    }
  }

}
