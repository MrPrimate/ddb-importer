import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * "Auril then targets a creature she can see within 60 feet of the crystal. The target must succeed
 * on a DC 21 Charisma saving throw or become trapped in the crystal ... A creature trapped in the
 * crystal is stunned ... and takes 21 (6d6) cold damage at the start of each of its turns. The
 * creature can repeat the saving throw at the end of each of its turns, freeing itself on a
 * success." The first save only traps; the cold is a turn-start roll and the repeat a turn-end save.
 */
export default class IceStasis extends _MonsterFeatureSupport {

  get range(): number | null {
    const match = (/\btargets a creature (?:she|he|it) can see within (\d+) feet\b/i).exec(this.text);
    return match ? Number(match[1]) : null;
  }

  get coldSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/\bat the start of each of its turns\b/i).test(sentence)
      && this.damageTokens(sentence).length > 0) ?? null;
  }

  get repeatSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/\brepeat the saving throw at the end of each of its turns\b/i).test(sentence)) ?? null;
  }

  get isStasis(): boolean {
    return (/\btrapped in the crystal is stunned\b/i).test(this.text) && this.coldSentence !== null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isStasis) return null;
    const range = this.range;
    return {
      primaryOnly: true,
      removeDamageParts: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      ...(range ? { rangeValue: range, rangeType: "ft", overrideRange: true } : {}),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const cold = this.coldSentence;
    if (!this.isStasis || !cold) return [];
    const activities: IDDBAdditionalActivity[] = [
      this.extra("Stasis Cold", "ddbIceStasisCold", "damage", {
        generateDamage: true,
        damageParts: this.damageTokens(cold).map((token) => token.part),
        activationOverride: activityActivation({ type: "turnStart", condition: cold }),
      }),
    ];
    const repeat = this.repeatSentence;
    const save = repeat
      ? this.saveExtra("Repeat Save", "ddbIceStasisSave", repeat, {
        activationOverride: activityActivation({
          type: "turnEnd",
          condition: "At the end of each of the trapped creature's turns. On a success, remove the stasis.",
        }),
      }, this.save())
      : null;
    if (save) activities.push(save);
    return activities;
  }

  override get clearAutoEffects(): boolean {
    return this.isStasis;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isStasis) return [];
    return [
      {
        name: "Ice Stasis: Trapped",
        statuses: ["Stunned"],
        activityTypesMatch: ["save"],
        activityIdsExclude: ["ddbIceStasisSave"],
        options: {
          transfer: false,
          description: "<p>Trapped in an ice crystal. The creature is stunned, has total cover against attacks and other effects from outside the crystal, and takes cold damage at the start of each of its turns. It repeats the saving throw at the end of each of its turns, freeing itself on a success.</p>",
        },
      },
    ];
  }

}
