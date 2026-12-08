import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import StatusRider from "./StatusRider";

/**
 * Whirlwind keeps the StatusRider Prone. The 2014 elemental wording also flings a creature that
 * fails ("flung up 20 feet ... 3 (1d6) bludgeoning damage for every 10 feet it was thrown"), and a
 * creature it is thrown at saves against "the same damage". The parser rolls the per-10-feet die
 * with the save's own damage and gives the struck creature's save none, so here the save keeps
 * its first damage, the surface strike is its own roll for the full distance, and the struck
 * creature's save deals the save's damage, as the SRD Air Elemental does.
 */
export default class Whirlwind extends StatusRider {

  /** The save's damage: the first damage the text names. */
  get firstDamage(): I5eDamagePart[] {
    const first = this.damageTokens(this.text)[0];
    return first ? [first.part] : [];
  }

  /** "flung up 20 feet" and "3 (1d6) bludgeoning damage for every 10 feet it was thrown" */
  get collision(): I5eDamagePart | null {
    const flung = this.text.match(/\b(?:flung|thrown|hurled) (?:up(?: to)? )?(\d+) feet\b/i)?.[1];
    const per = this.text.match(/\d+ \((\d+)d(\d+)\) (\w+) damage for every (\d+) feet it (?:was|is) (?:thrown|flung|hurled)/i);
    if (!flung || !per) return null;
    const count = Math.floor(Number(flung) / Number(per[4])) * Number(per[1]);
    if (count < 1) return null;
    return _MonsterFeatureSupport.basicDamagePart({
      number: count, denomination: Number(per[2]), types: [per[3].toLowerCase()], scalingMode: "none",
    });
  }

  /** "If the target is thrown at another creature, that creature must succeed on a DC 13 Dexterity saving throw ..." */
  get struckSentence(): string | null {
    return this.sentences(this.text)
      .find((sentence) => (/\b(?:thrown|flung|hurled) at another creature\b/i).test(sentence)) ?? null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.collision) return super.activity;
    return { removeDamageParts: true, damageParts: this.firstDamage };
  }

  override get additionalActivities(): Partial<IDDBAdditionalActivity>[] | null {
    const collision = this.collision;
    if (!collision) return super.additionalActivities;
    const activities: IDDBAdditionalActivity[] = [
      this.extra("Flung Into a Surface", "ddbFlungSurface1", "damage", {
        generateDamage: true,
        damageParts: [collision],
        activationOverride: {
          type: "special",
          value: null,
          condition: "A creature that failed the save and strikes an object, such as a wall or floor. The roll is for the full distance it was flung.",
        },
      }),
    ];
    const struck = this.struckSentence;
    const save = struck ? this.save(struck) : null;
    if (struck && save) {
      const sameDamage = (/\bthe same damage\b/i).test(struck);
      const extra = this.extra("Struck by a Flung Creature", "ddbFlungStruck01", "save", {
        generateSave: true,
        saveOverride: save,
        generateDamage: true,
        damageParts: sameDamage
          ? foundry.utils.deepClone(this.firstDamage)
          : this.damageTokens(struck).map((token) => token.part),
        onSave: (/\bhalf as much\b|\bhalf damage\b/i).test(struck) ? "half" : "none",
        activationOverride: { type: "special", value: null, condition: "A creature a flung creature is thrown at." },
      });
      // the Prone rider links to it
      extra.overrides = { noConsumeTargets: true };
      activities.push(extra);
    }
    return activities;
  }

}
