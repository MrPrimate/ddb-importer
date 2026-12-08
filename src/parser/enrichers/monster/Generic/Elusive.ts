import DDBEnricherData from "../../data/DDBEnricherData";
import _SaveAdvantageVsCondition from "./_SaveAdvantageVsCondition";

/**
 * Elusive, two traits of one name. Lazav's and Kaybella's "No attack roll has advantage against
 * Lazav unless he is incapacitated" suppresses an attacker's advantage while the holder is not
 * Incapacitated (AC5e only). The wind dragons' "advantage on ability checks and saving throws made
 * to avoid or escape an effect that would reduce its speed or grapple or restrain it" is save
 * advantage against the Grappled and Restrained conditions; the escape checks and the speed
 * reduction are left to the GM. Resolved by text rather than by name, so the Kender Skirmisher's
 * Elusive bonus action (Disengage or Hide) still resolves BasicActions.
 */
export default class Elusive extends _SaveAdvantageVsCondition {

  /** "No attack roll has advantage against <subject> unless/while ...", to the sentence's end. */
  static NO_ADVANTAGE = /\bNo attack roll (?:has|can have) advantage against ([^.,;]*?)(?= unless\b| while\b|[.,;]|$)[^.]*/gi;

  /** The escape clause to the sentence's end, after the sentence's subject; the statuses are read from it alone. */
  static ESCAPE_ADVANTAGE = /(?:^|[.!?]\s+)([^.]*?)\badvantage on ability checks and saving throws made to avoid or escape\b[^.]*\b(?:grapple|restrain)[^.]*/gi;

  /**
   * A subject that is someone the holder carries or guards: "its rider", "the mount's rider",
   * "allies", "each creature". "it", "her", "Lazav" and "The dragon has" are the holder.
   */
  static OTHER_SUBJECT = /'s\b|\b(?:its|their|his|her) (?!unless\b|while\b)\w|^\s*(?:an?|any|each|other|allied)\b|\b(?:rider|riders|ally|allies|creatures)\b/i;

  /**
   * The first sentence of `regex` whose subject (group 1) is the holder: never a carried or guarded
   * creature, and, given the holder's name words, a pronoun or a name word ("the summoner" is not
   * the familiar's). A rejected sentence does not hide a later one.
   */
  static holderMatch(regex: RegExp, text: string, names: string[] = []): RegExpExecArray | null {
    const search = new RegExp(regex.source, regex.flags);
    for (let match = search.exec(text); match; match = search.exec(text)) {
      // an opening clause ("While in its lair, the dragon has") is not the subject
      const subject = (match[1].split(",").at(-1) ?? "").toLowerCase();
      if (Elusive.OTHER_SUBJECT.test(subject)) continue;
      const pronoun = (/^\s*(?:it|him|her|them|he|she|they)\b/).test(subject);
      if (names.length > 0 && !pronoun && !names.some((name) => new RegExp(`\\b${name}\\b`).test(subject))) continue;
      return match;
    }
    return null;
  }

  static matches(text: string): boolean {
    return Elusive.holderMatch(Elusive.NO_ADVANTAGE, text) !== null || Elusive.holderMatch(Elusive.ESCAPE_ADVANTAGE, text) !== null;
  }

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
  }

  /** The holder's name words, for {@link Elusive.holderMatch}. */
  get holderNames(): string[] {
    return ((this.ddbParser as { ddbMonster?: { name?: string } } | null)?.ddbMonster?.name ?? "").toLowerCase()
      .split(/[\s,()'’-]+/)
      .filter((word) => word.length > 3)
      .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  }

  get denial(): RegExpExecArray | null {
    return Elusive.holderMatch(Elusive.NO_ADVANTAGE, this.text, this.holderNames);
  }

  override get saveAdvantageStatuses(): string[] {
    const clause = Elusive.holderMatch(Elusive.ESCAPE_ADVANTAGE, this.text, this.holderNames)?.[0];
    if (!clause) return [];
    return [
      ...((/\bgrapple/i).test(clause) ? ["grappled"] : []),
      ...((/\brestrain/i).test(clause) ? ["restrained"] : []),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const denial = this.denial;
    if (!denial) return super.effects;
    const gate = (/\bunless (?:he|she|it|they) (?:is|are) incapacitated\b|\bwhile (?:he|she|it|they) (?:isn't|is not|aren't) incapacitated\b/i).test(denial[0])
      ? "!opponentActor.statuses.incapacitated"
      : "true";
    return [
      {
        name: this.name,
        ac5eOnly: true,
        options: {
          transfer: true,
          description: `<p>${this.text}</p>`,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`${gate}; name=${this.name}`, 20, "flags.automated-conditions-5e.grants.attack.noAdvantage"),
        ],
      },
      // a text with the escape wording too keeps its save advantage
      ...super.effects,
    ];
  }

}
