import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * "she can banish that creature to a frigid extradimensional prison for 1 minute. While there, the
 * creature is incapacitated and takes 5 (1d10) cold damage at the start of each of its turns. At the
 * end of each of its turns, the creature can make a DC 14 Charisma saving throw, escaping the prison
 * on a success". The banishing itself allows no save, so the reaction applies the prison; the cold
 * is a turn-start roll and the Charisma save a turn-end roll of their own.
 */
export default class BanishingRebuke extends _MonsterFeatureSupport {

  get banishSeconds(): number | null {
    return (/\bbanish that creature\b/i).test(this.text) ? this.seconds(this.text) : null;
  }

  get coldSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/\bat the start of each of its turns\b/i).test(sentence)
      && this.damageTokens(sentence).length > 0) ?? null;
  }

  get escapeSentence(): string | null {
    return this.sentences(this.text).find((sentence) => (/\bat the end of each of its turns\b/i).test(sentence)
      && this.save(sentence) !== null) ?? null;
  }

  get isBanish(): boolean {
    return this.banishSeconds !== null && this.coldSentence !== null && this.escapeSentence !== null;
  }

  override get type(): IDDBActivityType | null {
    return this.isBanish ? _MonsterFeatureSupport.ACTIVITY_TYPES.UTILITY : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isBanish) return null;
    return {
      primaryOnly: true,
      removeDamageParts: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const cold = this.coldSentence;
    const escape = this.escapeSentence;
    if (!this.isBanish || !cold || !escape) return [];
    const activities: IDDBAdditionalActivity[] = [
      this.extra("Prison Cold", "ddbBanishRebukeC", "damage", {
        generateDamage: true,
        damageParts: this.damageTokens(cold).map((token) => token.part),
        activationOverride: activityActivation({ type: "turnStart", condition: cold }),
      }),
    ];
    const save = this.saveExtra("Escape", "ddbBanishRebukeE", escape, {
      activationOverride: activityActivation({
        type: "turnEnd",
        condition: "At the end of each of the banished creature's turns. On a success, remove the prison.",
      }),
    });
    if (save) activities.push(save);
    return activities;
  }

  override get clearAutoEffects(): boolean {
    return this.isBanish;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isBanish) return [];
    return [
      {
        name: "Banished",
        statuses: ["Incapacitated"],
        activityTypesMatch: ["utility"],
        options: {
          transfer: false,
          durationSeconds: this.banishSeconds,
          description: "<p>Banished to a frigid prison. The creature takes cold damage at the start of each of its turns and can make a saving throw at the end of each of its turns to escape.</p>",
        },
      },
    ];
  }

}
