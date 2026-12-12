import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "the target subtracts 1d4 from the next saving throw it makes before the end of the noggle's next
 * turn": a -1d4 save penalty on the hit, ending after one save with DAE and midi-qol, else at the
 * end of the noggle's next turn.
 */
export default class BefuddlingRay extends _MonsterFeatureSupport {

  get penaltyDie(): string | null {
    return this.text.match(/\bthe target subtracts (\d*d\d+) from the next saving throw it makes before the end of [\w'’ ]+? next turn\b/i)?.[1] ?? null;
  }

  override get effects(): IDDBEffectHint[] {
    const die = this.penaltyDie;
    if (!die) return [];
    return [
      {
        name: `${this.key}: Befuddled`,
        activityTypesMatch: ["attack"],
        options: {
          expiry: "sourceEnd",
          description: `Subtract ${die} from the next saving throw. Without DAE and midi-qol, remove the effect after that save.`,
        },
        daeSpecialDurations: ["isSave"],
        changes: [_MonsterFeatureSupport.ChangeHelper.ruleBonusChange("save", `-${die}`)],
      },
    ];
  }

}
