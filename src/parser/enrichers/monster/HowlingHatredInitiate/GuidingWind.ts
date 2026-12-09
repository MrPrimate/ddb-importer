import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** A bonus action granting advantage on the next ranged attack roll before the end of its next turn. */
export default class GuidingWind extends _MonsterFeatureSupport {

  get applies(): boolean {
    return (/\bgains advantage on the next ranged attack roll\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    return this.applies ? { targetType: "self", rangeSelf: true } : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Guiding Wind",
        changes: [
          C.ruleAdvantageChange("attack", { conditions: C.RANGED_ATTACK_FILTER }),
        ],
        ac5eChanges: [
          C.ac5eChange("once; actionType.rwak || actionType.rsak", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
        // midi-qol (reading DAE's 1Attack duration) and AC5e each end the effect after the one attack;
        // the native expiry is the ceiling
        daeSpecialDurations: ["1Attack:rwak", "1Attack:rsak"],
        daeStackable: "noneName",
        options: {
          expiry: "sourceEnd",
          description: "Advantage on the next ranged attack roll before the end of its next turn. Without midi-qol or AC5e it lasts for every ranged attack until then.",
        },
      },
    ];
  }

}
