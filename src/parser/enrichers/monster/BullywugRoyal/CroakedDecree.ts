import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * "Each ally of the royal that is within 60 feet of the royal and can hear the pronouncement has
 * advantage on its first attack roll on its next turn."
 */
export default class CroakedDecree extends _MonsterFeatureSupport {

  get applies(): boolean {
    return (/\bhas advantage on its first attack roll on its next turn\b/i).test(this.text);
  }

  override get activity(): IDDBActivityData | null {
    return this.applies ? { targetType: "ally" } : null;
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.applies) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Croaked Decree",
        changes: [C.ruleAdvantageChange("attack")],
        ac5eChanges: [C.ac5eChange("once", 20, "flags.automated-conditions-5e.attack.advantage")],
        // midi-qol (reading DAE's 1Attack duration) and AC5e each end the effect after the one attack;
        // the native expiry is the ceiling
        daeSpecialDurations: ["1Attack"],
        daeStackable: "noneName",
        options: {
          expiry: "targetEnd",
          description: "Advantage on the first attack roll on its next turn. Without midi-qol or AC5e it lasts for every attack roll until the end of that turn.",
        },
      },
    ];
  }

}
