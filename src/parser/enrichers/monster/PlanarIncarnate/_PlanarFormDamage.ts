import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "necrotic damage if the incarnate is a Fiend or radiant damage if the incarnate is a Celestial":
 * the parser keeps the first type for both forms. The stat block's form, in its name, picks the
 * type; a name naming neither form offers both.
 */
export default abstract class _PlanarFormDamage extends _MonsterFeatureSupport {

  static MATCH = /\b\d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\) (\w+) damage if the [\w ]+? is an? (\w+) or (\w+) damage if the [\w ]+? is an? (\w+)\b/i;

  get formDamage(): { formula: string; types: string[] } | null {
    const match = _PlanarFormDamage.MATCH.exec(this.text);
    if (!match) return null;
    const known = _MonsterFeatureSupport.allDamageTypes();
    const options = [
      { type: match[2].toLowerCase(), form: match[3].toLowerCase() },
      { type: match[4].toLowerCase(), form: match[5].toLowerCase() },
    ];
    if (!options.every((option) => known.includes(option.type))) return null;
    const monster = (this.parser.ddbMonster?.name ?? "").toLowerCase();
    const own = options.find((option) => monster.includes(option.form));
    return { formula: match[1], types: own ? [own.type] : options.map((option) => option.type) };
  }

  /** The typed part replacing the parser's, or null when the wording does not match. */
  get formPart(): I5eDamagePart | null {
    const form = this.formDamage;
    if (!form) return null;
    return { ...this.damage(form.formula, form.types[0]), types: form.types } as I5eDamagePart;
  }

}
