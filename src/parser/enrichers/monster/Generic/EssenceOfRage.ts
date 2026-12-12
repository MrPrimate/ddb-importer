import _MonsterFeatureSupport from "./_MonsterFeatureSupport";

/**
 * Essence of Rage: a failed Charisma save leaves the target enraged until the end of its next turn,
 * with Advantage on melee attack rolls and attack rolls against it made with Advantage. Moving to
 * and attacking the nearest creature other than the spirit is by hand.
 */
export default class EssenceOfRage extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bbe enraged until the end of its next turn\b/i).test(this.text)) return [];
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Enraged",
        activityTypesMatch: ["save"],
        options: {
          expiry: "targetEnd",
          description: "Attack rolls against it have advantage. Must move to and attack the nearest creature other than the spirit.",
        },
        changes: [C.ruleAdvantageChange("attack", { conditions: [C.MELEE_ATTACK_FILTER] })],
        midiChanges: [C.customChange("1", 20, "flags.midi-qol.grants.advantage.attack.all")],
        ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.advantage")],
      },
    ];
  }

}
