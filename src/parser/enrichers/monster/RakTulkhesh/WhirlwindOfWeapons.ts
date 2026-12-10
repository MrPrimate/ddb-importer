import DamageAura from "../Generic/DamageAura";

/**
 * "A magical aura of weapons surrounds Rak Tulkhesh in a 10 foot radius. At the start of each of his
 * turns, any other creature in the aura takes 14 (4d6) force damage": the shared damage aura, its
 * radius named in the sentence before the turn.
 */
export default class WhirlwindOfWeapons extends DamageAura {

  override get aura(): { radius: string; edge: string; parts: I5eDamagePart[] } | null {
    const radius = (/\baura of [\w ]+? surrounds [\w ]+? in a (\d+)[- ]foot radius\b/i).exec(this.text)?.[1];
    const turn = this.sentences(this.text).find((sentence) => (/^At the (?:start|end) of each of (?:his|her|its|their) turns\b/i).test(sentence));
    if (!radius || !turn) return null;
    const edge = (/^At the (start|end)/i).exec(turn)?.[1].toLowerCase() ?? "start";
    const parts = this.damageTokens(turn).map((token) => token.part);
    return parts.length > 0 ? { radius, edge, parts } : null;
  }

}
