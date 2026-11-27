import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The caster is Invisible until the end of their next turn and can use a Bonus Action to move their
 * Speed without provoking Opportunity Attacks. The spell ends after an attack roll, dealing damage
 * or casting a spell: DAE ends it after an attack or a spell, the damage case by hand.
 */
export default class LokisEscape extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Loki's Escape: Invisible",
        statuses: ["Invisible"],
        daeSpecialDurations: ["1Attack", "1Spell"],
        options: {
          expiry: "targetEnd",
          description: "You are Invisible until the end of your next turn, and can use a Bonus Action to move up to your Speed without provoking Opportunity Attacks. The spell ends early after you make an attack roll, deal damage or cast a spell.",
        },
      },
    ];
  }

}
