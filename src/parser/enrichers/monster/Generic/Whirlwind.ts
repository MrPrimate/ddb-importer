import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import StatusRider from "./StatusRider";

/**
 * Whirlwind keeps the StatusRider Prone. The 2014 elemental wording also flings a creature that
 * fails ("flung up 20 feet ... 3 (1d6) bludgeoning damage for every 10 feet it was thrown"), and a
 * creature it is thrown at saves against "the same damage". The parser rolls the per-10-feet die
 * with the save's own damage and gives the struck creature's save none, so here the save keeps
 * its first damage, the surface strike is its own roll whose scaling picks the distance flung (one
 * die per 10 feet, up to the flung distance), and "the same damage" the struck creature's save
 * deals is that collision damage, scaled the same way, as the SRD Air Elemental's Creature
 * Collision Save is.
 */
export default class Whirlwind extends StatusRider {

  /** The save's damage: the first damage the text names. */
  get firstDamage(): I5eDamagePart[] {
    const first = this.damageTokens(this.text)[0];
    return first ? [first.part] : [];
  }

  /**
   * "flung up 20 feet" and "3 (1d6) bludgeoning damage for every 10 feet it was thrown": the die for
   * one step, scaling by a die per further step, and the number of steps the flung distance allows.
   */
  get collision(): { part: I5eDamagePart; steps: number; stepFeet: number } | null {
    const flung = this.text.match(/\b(?:flung|thrown|hurled) (?:up(?: to)? )?(\d+) feet\b/i)?.[1];
    const per = this.text.match(/\d+ \((\d+)d(\d+)\) (\w+) damage for every (\d+) feet it (?:was|is) (?:thrown|flung|hurled)/i);
    if (!flung || !per) return null;
    const steps = Math.floor(Number(flung) / Number(per[4]));
    if (steps < 1) return null;
    return {
      part: _MonsterFeatureSupport.basicDamagePart({
        number: Number(per[1]), denomination: Number(per[2]), types: [per[3].toLowerCase()],
        scalingMode: "whole", scalingNumber: Number(per[1]),
      }),
      steps,
      stepFeet: Number(per[4]),
    };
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
    const surface = this.extra("Flung Into a Surface", "ddbFlungSurface1", "damage", {
      generateDamage: true,
      damageParts: [collision.part],
      activationOverride: {
        type: "special",
        value: null,
        condition: `A creature that failed the save and strikes an object, such as a wall or floor. Scale by the distance flung: one step per ${collision.stepFeet} feet, up to ${collision.steps * collision.stepFeet} feet.`,
      },
    });
    if (collision.steps > 1) surface.overrides = { ...surface.overrides, addConsumptionScalingMax: `${collision.steps}` };
    const activities: IDDBAdditionalActivity[] = [surface];
    const struck = this.struckSentence;
    const save = struck ? this.save(struck) : null;
    if (struck && save) {
      const sameDamage = (/\bthe same damage\b/i).test(struck);
      const extra = this.extra("Struck by a Flung Creature", "ddbFlungStruck01", "save", {
        generateSave: true,
        saveOverride: save,
        generateDamage: true,
        damageParts: sameDamage
          ? [foundry.utils.deepClone(collision.part)]
          : this.damageTokens(struck).map((token) => token.part),
        onSave: (/\bhalf as much\b|\bhalf damage\b/i).test(struck) ? "half" : "none",
        activationOverride: {
          type: "special",
          value: null,
          condition: sameDamage
            ? `A creature a flung creature is thrown at. Scale by the distance flung: one step per ${collision.stepFeet} feet, up to ${collision.steps * collision.stepFeet} feet.`
            : "A creature a flung creature is thrown at.",
        },
      });
      // the Prone rider links to it
      extra.overrides = {
        noConsumeTargets: true,
        ...(sameDamage && collision.steps > 1 ? { addConsumptionScalingMax: `${collision.steps}` } : {}),
      };
      activities.push(extra);
    }
    return activities;
  }

}
