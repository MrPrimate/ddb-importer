import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * The line's Dexterity save deals its force damage, halved on a success, and flings a creature that
 * fails. The flung creature's bludgeoning damage when it strikes a surface (1d6 for every 10 feet
 * it was flung) is not the line's, and a creature it is flung into makes a save of its own against
 * the same damage. The parser rolled the collision die with the line's damage, so a success
 * halved it too. Here the line keeps its own damage, and the collision and the struck creature's
 * save are their own activities.
 */
export default class Earthstrike extends _MonsterFeatureSupport {

  /** The line's force damage: the first damage the text names. */
  get lineDamage(): I5eDamagePart[] {
    const first = this.damageTokens(this.text)[0];
    return first ? [first.part] : [];
  }

  /** "flung 20 feet away" and "takes 3 (1d6) bludgeoning damage for every 10 feet it was flung" */
  get collision(): { part: I5eDamagePart } | null {
    const flung = this.text.match(/\bflung (\d+) feet\b/i)?.[1];
    const per = this.text.match(/(\d+) \((\d+)d(\d+)\) (\w+) damage for every (\d+) feet it was flung/i);
    if (!flung || !per) return null;
    const count = Math.floor(Number(flung) / Number(per[5])) * Number(per[2]);
    if (count < 1) return null;
    return {
      part: _MonsterFeatureSupport.basicDamagePart({
        number: count, denomination: Number(per[3]), types: [per[4].toLowerCase()], scalingMode: "none",
      }),
    };
  }

  /** "If the creature is flung at another creature, that creature must succeed on a DC 16 Dexterity saving throw ..." */
  get struckSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/\bflung at another creature\b/i).test(sentence)) ?? null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.collision) return null;
    return { removeDamageParts: true, damageParts: this.lineDamage };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const collision = this.collision;
    if (!collision) return [];
    const activities: IDDBAdditionalActivity[] = [
      this.extra("Flung Into a Surface", "ddbFlungSurface1", "damage", {
        generateDamage: true,
        damageParts: [collision.part],
        activationOverride: {
          type: "special",
          value: null,
          condition: "A creature that failed the save and strikes a solid surface. The roll is for the full distance it was flung.",
        },
      }),
    ];
    const struck = this.struckSentence;
    const save = struck ? this.save(struck) : null;
    if (struck && save) {
      const extra = this.extra("Struck by a Flung Creature", "ddbFlungStruck01", "save", {
        generateSave: true,
        saveOverride: save,
        generateDamage: true,
        damageParts: [foundry.utils.deepClone(collision.part)],
        onSave: "none",
        activationOverride: { type: "special", value: null, condition: "A creature a flung creature is flung at." },
      });
      // the parser's Prone links to it
      extra.overrides = { noConsumeTargets: true };
      activities.push(extra);
    }
    return activities;
  }

}
