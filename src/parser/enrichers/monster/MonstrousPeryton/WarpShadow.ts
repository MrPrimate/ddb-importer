import { NUMBER_MATRIX } from "../../../../config/dictionary/generics/numbers";
import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "The peryton chooses up to three creatures within 60 feet of it ... or become cursed. While
 * cursed, whenever the creature makes an attack roll, an ability check, or a saving throw, it must
 * roll a d4 and subtract that number from the roll": the penalty goes on the parser's Cursed effect,
 * and the targets are chosen rather than an area.
 */
export default class WarpShadow extends _MonsterFeatureSupport {

  get die(): string | null {
    return (/\bmust roll an? (d\d+) and subtract that number from the roll\b/i).exec(this.text)?.[1] ?? null;
  }

  get count(): string {
    const word = (/\bchooses up to (\w+) creatures\b/i).exec(this.text)?.[1]?.toLowerCase() ?? "";
    if ((/^\d+$/).test(word)) return word;
    return `${NUMBER_MATRIX.find((entry) => entry.natural === word)?.num ?? ""}`;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.die) return null;
    return { targetType: "creature", targetCount: this.count, noTemplate: true };
  }

  override async cleanup(): Promise<void> {
    const die = this.die;
    if (!die) return;
    const C = _MonsterFeatureSupport.ChangeHelper;
    for (const effect of (this.document.effects ?? []) as I5eEffectData[]) {
      if (!(effect.statuses ?? []).includes("cursed")) continue;
      effect.system ??= {};
      (effect.system.changes ??= []).push(
        C.ruleBonusChange("attack", `-1${die}`),
        C.ruleBonusChange("check", `-1${die}`),
        C.ruleBonusChange("save", `-1${die}`),
      );
    }
  }

}
