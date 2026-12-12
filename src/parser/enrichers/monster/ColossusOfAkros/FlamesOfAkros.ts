import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { activityActivation } from "../../data/ActivityShapes";

/**
 * "Magical flames issue from the colossus toward up to three creatures the colossus can see within
 * 90 feet of it. Each target must make a DC 24 Dexterity saving throw, taking 36 (8d8) fire damage
 * on a failed save ... On a failed save, a target also magically catches fire for 1 minute. At the
 * end of each of its turns thereafter, the burning target repeats the saving throw. It takes 18
 * (4d8) fire damage on a failed save, and the effect ends on a successful one." The first save
 * rolls only the first damage, on the chosen targets, and sets them burning; the repeat is a
 * turn-end save of its own, and a success there removes the burning by hand.
 */
export default class FlamesOfAkros extends _MonsterFeatureSupport {

  get targets(): { count: string; range: string } | null {
    const match = (/\btoward up to (\w+) creatures?\b[^.]*?\bwithin (\d+) feet\b/i).exec(this.text);
    if (!match) return null;
    const word = match[1].toLowerCase();
    const count = (/^\d+$/).test(word) ? word : `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
    return count ? { count, range: match[2] } : null;
  }

  /** The sentence of the first save, which holds its damage. */
  get firstSave(): string | null {
    return this.sentences(this.text).find((sentence) => (/\bsaving throw\b/i).test(sentence) && this.damageTokens(sentence).length > 0) ?? null;
  }

  /** The repeated save and the damage it deals, two sentences in the printed text. */
  get repeat(): string | null {
    const sentences = this.sentences(this.text);
    const index = sentences.findIndex((sentence) => (/\brepeats the saving throw\b/i).test(sentence));
    if (index === -1) return null;
    const damage = sentences.slice(index, index + 2).join(" ");
    return this.damageTokens(damage).length > 0 ? damage : null;
  }

  override get activity(): IDDBActivityData | null {
    const targets = this.targets;
    const first = this.firstSave;
    if (!targets || !first) return null;
    return {
      primaryOnly: true,
      targetType: "creature",
      targetCount: targets.count,
      targetChoice: true,
      noTemplate: true,
      rangeValue: Number(targets.range),
      rangeType: "ft",
      overrideRange: true,
      removeDamageParts: true,
      damageParts: this.damageTokens(first).map((token) => token.part),
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const repeat = this.repeat;
    const save = this.save();
    if (!repeat || !this.activity) return [];
    const burning = this.saveExtra("Burning", "ddbFlamesAkrosBn", repeat, {
      activationOverride: activityActivation({
        type: "turnEnd",
        condition: "At the end of each of the burning target's turns. On a success, remove the burning.",
      }),
      targetOverride: _MonsterFeatureSupport.targetWith({ type: "creature", count: "1" }),
    }, save);
    return burning ? [burning] : [];
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.activity || !(/\bcatches fire for 1 minute\b/i).test(this.text)) return [];
    return [
      {
        name: "Burning",
        activityTypesMatch: ["save"],
        activityIdsExclude: ["ddbFlamesAkrosBn"],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "<p>Burning. At the end of each of its turns, the creature repeats the saving throw, taking fire damage on a failure and ending the effect on a success.</p>",
        },
      },
    ];
  }

}
