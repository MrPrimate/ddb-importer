import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Ambusher: Advantage on attack rolls in the first round against a creature yet to act. Wordings
 * that only need the target not to have had its turn are checked by AC5e outright. Surprise is an
 * opt-in, since no module tracks it: "any creature it surprised" (2014 surprise ends with the
 * creature's first turn) is still limited to targets yet to act, while "any creature that began the
 * combat surprised" and "any creature that is surprised" hold for the whole first round. "Any hit
 * ... against such a creature is a Critical Hit" adds the same opt-in on the damage roll. The 2014
 * Assassinate's automatic Advantage against creatures yet to act comes with "Any hit ... against a
 * surprised creature is a critical hit", an opt-in limited to targets yet to act; its "During its
 * first turn" also needs the roll to be on the creature's own turn. The variant granting Advantage
 * on Initiative gets the native initiative mode instead, with Surprised immunity when the trait also
 * says the creature can't be surprised, and with attack roll Disadvantage suppressed when it says
 * the creature can't have Disadvantage on attack rolls; a trait that only says it can't be
 * surprised gets the immunity alone.
 */
export default class Ambusher extends DDBEnricherData {

  get text(): string {
    return (this.ddbParser?.strippedHtml ?? "").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  }

  override get effects(): IDDBEffectHint[] {
    const text = this.text;
    const initiative = (/advantage on initiative/i).test(text);
    const unsurprised = (/\b(?:can't|cannot) be surprised?\b/i).test(text);
    if (initiative || (unsurprised && !(/advantage on attack rolls/i).test(text))) {
      return [
        {
          options: { transfer: true },
          name: this.name,
          changes: [
            ...(initiative ? [DDBEnricherData.ChangeHelper.advantageInitiativeChange()] : []),
            ...(unsurprised ? [DDBEnricherData.ChangeHelper.conditionImmunityChange("surprised")] : []),
            // dnd5e's upgrade to 0 suppresses every source of Disadvantage and keeps Advantage
            ...((/\b(?:can't|cannot) have disadvantage on attack rolls\b/i).test(text)
              ? [DDBEnricherData.ChangeHelper.upgradeChange("0", 20, "system.rolls.attack.mode")]
              : []),
          ],
        },
      ];
    }
    if (!(/advantage on attack rolls/i).test(text)) return [];
    const firstRound = "combat.round === 1";
    const yetToAct = `${firstRound} && combat.turn < opponentActor.combatTurn`;
    // "During its first turn" excludes reactions such as opportunity attacks on other turns
    const ownTurn = (/\bduring (?:its|his|her|their) first turn\b/i).test(text);
    const surprised = (/surprise/i).test(text) && !(/(?:had|taken) a turn/i).test(text);
    const wholeRound = (/began the (?:combat|encounter) surprise|\bis surprised\b/i).test(text);
    const optIn = (condition: string, description: string) =>
      `optin; ${condition}; name=${this.name}; description=${description}`;
    const value = !surprised
      ? `${yetToAct}${ownTurn ? " && isTurn" : ""}`
      : optIn(
        wholeRound ? firstRound : yetToAct,
        wholeRound ? "Attack against a creature that began this combat surprised" : "Attack against a creature surprised at the start of this combat",
      );
    const surprisedCritical = !surprised && (/\bsurprised? creature is a critical hit/i).test(text);
    const firstHit = (/\bthe first hit\b[^.]*\bis a critical hit/i).test(text);
    const critical = (surprised && (/is a critical hit/i).test(text)) || surprisedCritical;
    const changes = [
      DDBEnricherData.ChangeHelper.ac5eChange(value, 20, "flags.automated-conditions-5e.attack.advantage"),
    ];
    if (critical) {
      changes.push(DDBEnricherData.ChangeHelper.ac5eChange(
        surprisedCritical
          ? optIn(yetToAct, `${firstHit ? "First hit" : "Hit"} against a creature surprised at the start of this combat`)
          : optIn(firstRound, "Hit against a creature that began this combat surprised"),
        20,
        "flags.automated-conditions-5e.damage.critical",
      ));
    }
    return [
      {
        options: {
          transfer: true,
          description: surprised
            ? `Advantage on attack rolls in the first round of combat against a surprised creature${critical ? ", and its hits are Critical Hits" : ""}: tick the ${this.name} option on the roll.`
            : `Advantage on attack rolls ${ownTurn ? "during its first turn" : "in the first round of combat"} against a creature that has not yet taken its turn.${surprisedCritical ? ` ${firstHit ? "The first hit" : "Hits"} against a surprised creature ${firstHit ? "is a Critical Hit" : "are Critical Hits"}: tick the ${this.name} option on the damage roll.` : ""}`,
        },
        name: this.name,
        ac5eOnly: true,
        ac5eChanges: changes,
      },
    ];
  }

}
