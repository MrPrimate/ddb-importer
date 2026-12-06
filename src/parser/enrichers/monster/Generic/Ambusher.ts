import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Ambusher: Advantage on attack rolls in the first round against a creature yet to act. Wordings
 * that only need the target not to have had its turn are checked by AC5e outright. Surprise is an
 * opt-in, since no module tracks it: "any creature it surprised" (2014 surprise ends with the
 * creature's first turn) is still limited to targets yet to act, while "any creature that began the
 * combat surprised" and "any creature that is surprised" hold for the whole first round. "Any hit
 * ... against such a creature is a Critical Hit" adds the same opt-in on the damage roll. The
 * variant granting Advantage on Initiative gets the native initiative mode instead.
 */
export default class Ambusher extends DDBEnricherData {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  }

  override get effects(): IDDBEffectHint[] {
    const text = this.text;
    if ((/advantage on initiative/i).test(text)) {
      return [
        {
          options: { transfer: true },
          name: this.name,
          changes: [DDBEnricherData.ChangeHelper.advantageInitiativeChange()],
        },
      ];
    }
    if (!(/advantage on attack rolls/i).test(text)) return [];
    const firstRound = "combat.round === 1";
    const yetToAct = `${firstRound} && combat.turn < opponentActor.combatTurn`;
    const surprised = (/surprise/i).test(text) && !(/(?:had|taken) a turn/i).test(text);
    const wholeRound = (/began the (?:combat|encounter) surprise|\bis surprised\b/i).test(text);
    const optIn = (condition: string, description: string) =>
      `optin; ${condition}; name=${this.name}; description=${description}`;
    const value = !surprised
      ? yetToAct
      : optIn(
        wholeRound ? firstRound : yetToAct,
        wholeRound ? "Attack against a creature that began this combat surprised" : "Attack against a creature surprised at the start of this combat",
      );
    const critical = surprised && (/is a critical hit/i).test(text);
    const changes = [
      DDBEnricherData.ChangeHelper.ac5eChange(value, 20, "flags.automated-conditions-5e.attack.advantage"),
    ];
    if (critical) {
      changes.push(DDBEnricherData.ChangeHelper.ac5eChange(
        optIn(firstRound, "Hit against a creature that began this combat surprised"),
        20,
        "flags.automated-conditions-5e.damage.critical",
      ));
    }
    return [
      {
        options: {
          transfer: true,
          description: surprised
            ? `Advantage on attack rolls in the first round of combat against a surprised creature${critical ? ", and its hits are Critical Hits" : ""}: tick the Ambusher option on the roll.`
            : "Advantage on attack rolls in the first round of combat against a creature that has not yet taken its turn.",
        },
        name: this.name,
        ac5eOnly: true,
        ac5eChanges: changes,
      },
    ];
  }

}
