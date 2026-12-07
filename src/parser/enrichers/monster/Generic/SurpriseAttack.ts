import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * "If the bugbear surprises a creature and hits it with an attack during the first round of
 * combat, the target takes an extra 7 (2d6) damage." The parser's damage activity stays as the
 * manual claim. AC5e cannot tell whether a creature is surprised, so the dice are an opt-in on
 * damage rolls in round 1, offered against a creature that has not acted yet, as Ambusher's
 * surprised wording is. The medusa's "against any creature that is surprised" covers the whole
 * round and also grants advantage. An attack named in the text ("hits it with a beak attack")
 * limits the dice to that weapon.
 */
export default class SurpriseAttack extends DDBEnricherData {

  // AC5e reports a combatant's turn index, -1 for a token outside the combat
  static FIRST_ROUND = "combat.round === 1 && rollingActor.combatTurn >= 0 && opponentActor.combatTurn >= 0";

  static YET_TO_ACT = `${SurpriseAttack.FIRST_ROUND} && combat.turn < opponentActor.combatTurn`;

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/\s+/g, " ");
  }

  get #dice(): string | null {
    const match = (/\bsurprise[sd]?\b.*?\bfirst round of combat\b.*?\bextra \d+ \((\d+d\d+)\)/i).exec(this.text)
      ?? (/\bduring the first round of combat\b.*?\bsurprised\b.*?\bextra \d+ \((\d+d\d+)\)/i).exec(this.text);
    return match?.[1] ?? null;
  }

  /** "hits it with a beak attack": the weapon the dice are limited to ("a melee attack" names none) */
  get #weapon(): string | null {
    const word = (/\bhits it with an? (\w+) attack\b/i).exec(this.text)?.[1].toLowerCase() ?? null;
    return word && !["melee", "ranged", "weapon", "spell", "natural"].includes(word) ? word : null;
  }

  override get effects(): IDDBEffectHint[] {
    const dice = this.#dice;
    if (!dice) return [];
    const wholeRound = (/\bagainst any creature that is surprised\b/i).test(this.text);
    const advantage = wholeRound && (/\bhas advantage on attack rolls against any creature that is surprised\b/i).test(this.text);
    const weapon = this.#weapon;
    const gate = wholeRound ? SurpriseAttack.FIRST_ROUND : SurpriseAttack.YET_TO_ACT;
    // the item's name without a qualifier ("Beak (True Form Only)"), singular or plural
    const scope = weapon ? ` && ['${weapon}', '${weapon}s'].includes(String(item.name ?? '').toLowerCase().split(' (')[0].trim())` : "";
    const target = wholeRound ? "a creature that began this combat surprised" : "a creature surprised at the start of this combat";
    const optIn = (description: string) => `optin; name=${this.name}; description=${description}`;
    return [
      {
        options: {
          transfer: true,
          description: `Extra ${dice} damage on a ${weapon ? `${weapon} ` : ""}hit in the first round of combat against a surprised creature${advantage ? ", with advantage on the attack" : ""}: tick the ${this.name} option on the roll.`,
        },
        name: this.name,
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            `bonus=${dice}; ${optIn(`Hit against ${target}`)}; hasAttack && ${gate}${scope}`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
          ...(advantage
            ? [DDBEnricherData.ChangeHelper.ac5eChange(`${optIn(`Attack against ${target}`)}; ${gate}`, 20, "flags.automated-conditions-5e.attack.advantage")]
            : []),
        ],
      },
    ];
  }

}
