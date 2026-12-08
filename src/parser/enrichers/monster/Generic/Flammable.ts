import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Flammable: "If the elemental takes fire damage, it ignites. It takes 7 (2d6) fire damage at the
 * start of each of its turns and its weapon attacks deal an additional 7 (2d6) fire damage." The
 * parser's start-of-turn damage stays; the extra damage on the creature's attacks is a toggle the
 * GM enables while it burns, as nothing tracks the ignition or what puts it out. Other wordings
 * (extra fire damage taken, an explosion) keep the parser's activities only.
 */
export default class Flammable extends _MonsterFeatureSupport {

  /** The extra damage on the creature's own attacks while it burns, and which attacks carry it. */
  get ignitedBonus(): { formula: string; type: string; melee: boolean; named: string[] } | null {
    if (!(/\bignites?\b/i).test(this.text)) return null;
    // DDB prints "deal anadditional" on one tar-rasque; "its melee attacks and Taruption" also
    // names an action that is not an attack roll, so its dice are left to the GM
    const match = this.text.match(
      // case-sensitive, so a named action is a capitalised name ("Jet of Pitch") and "and its bite" is not one
      /\b[Ii]ts ([Ww]eapon|[Mm]elee) attacks((?: and [A-Z][\w-]*(?: (?:(?:of|the) )?[A-Z][\w-]*)*)*) deal an ?additional (?:\d+ \((\d+d\d+(?:\s*[+-]\s*\d+)?)\)|(\d+)) (\w+) [Dd]amage/,
    );
    if (!match) return null;
    return {
      formula: (match[3] ?? match[4]).replace(/\s/g, ""),
      type: match[5].toLowerCase(),
      melee: match[1].toLowerCase() === "melee",
      named: (match[2] ?? "").split(/ and /).map((name) => name.trim()).filter((name) => name.length > 0),
    };
  }

  override get effects(): IDDBEffectHint[] {
    const bonus = this.ignitedBonus;
    if (!bonus) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    const value = `${bonus.formula}[${bonus.type}]`;
    const keys = bonus.melee
      ? ["system.rolls.damage.mwak.bonus", "system.rolls.damage.msak.bonus"]
      : ["system.rolls.damage.mwak.bonus", "system.rolls.damage.rwak.bonus"];
    return [
      {
        name: `${this.key}: Ignited`,
        options: {
          transfer: true,
          disabled: true,
          description: `<p>Enable this effect while the creature is ignited: its ${bonus.melee ? "melee" : "weapon"} attacks deal an extra ${value} damage.${bonus.named.length > 0 ? ` Add the same damage to ${bonus.named.join(" and ")} by hand.` : ""} Ignition and what extinguishes it are not detected.</p><p>${this.text}</p>`,
        },
        changes: keys.map((key) => C.unsignedAddChange(value, 20, key)),
      },
    ];
  }

}
