import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * A failed Wisdom save engulfs the target, which is Restrained and Blinded until it escapes. The
 * parser queues the helper's Persuasion check beside enricher activities, but not its turn-start
 * damage, so that is built here, beside the engulfed target's own escape save at the start of its
 * turn, whose success ends the effect by hand.
 */
export default class EngulfingNightmare extends _MonsterFeatureSupport {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities: IDDBAdditionalActivity[] = [];
    const ongoing = this.sentences(this.text).find((sentence) => (/\bat the start of each of\b/i).test(sentence));
    const parts = ongoing ? this.damageTokens(ongoing).map((token) => this.damage(token.formula, token.type, { recurring: true })) : [];
    if (ongoing && parts.length > 0) {
      activities.push(this.extra("Ongoing Damage", "ddbOngoingDmg001", "damage", {
        generateDamage: true,
        damageParts: parts,
        activationOverride: activityActivation({ type: "turnStart", condition: ongoing }),
      }));
    }
    const escape = this.sentences(this.text).find((sentence) => (/\bescapes at the start of its turn\b/i).test(sentence));
    const save = escape ? this.save(escape) : null;
    if (!save) return activities;
    return [
      ...activities,
      this.extra("Escape Save", "ddbEngulfEscape1", "save", {
        generateSave: true,
        saveOverride: save,
        activationOverride: activityActivation({
          type: "turnStart",
          condition: "At the start of its turn the engulfed target escapes on a success; remove the effect.",
        }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (!(/\brestrained and blinded\b/i).test(this.text)) return [];
    return [
      {
        name: "Engulfing Nightmare: Engulfed",
        statuses: ["Restrained", "Blinded"],
        activityTypesMatch: ["save"],
        activityIdsExclude: ["ddbEngulfEscape1"],
        options: {
          description: "Engulfed by the dream eater: Restrained and Blinded, moving with it, until it escapes.",
        },
      },
    ];
  }

}
