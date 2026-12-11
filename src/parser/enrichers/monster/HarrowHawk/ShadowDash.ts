import Teleport from "../Generic/Teleport";

/**
 * The hawk teleports, then has Advantage on the first melee attack it makes before the end of the
 * turn. The native rule lasts the turn (core turnEnd: dnd5e skips a targetEnd expiry on the turn it
 * was applied, so that would run through the hawk's next turn); midi-qol (reading DAE's 1Attack
 * duration) and AC5e each end the effect after the one melee attack.
 */
export default class ShadowDash extends Teleport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\badvantage on the first melee attack\b/i).test(this.text)) return super.effects;
    const C = Teleport.ChangeHelper;
    return [
      ...super.effects,
      {
        name: "Shadow Dash",
        activityTypesMatch: ["teleport"],
        changes: [C.ruleAdvantageChange("attack", { conditions: C.MELEE_ATTACK_FILTER })],
        ac5eChanges: [C.ac5eChange("once; actionType.mwak || actionType.msak", 20, "flags.automated-conditions-5e.attack.advantage")],
        daeSpecialDurations: ["1Attack:mwak", "1Attack:msak"],
        options: {
          durationSeconds: null,
          expiry: "turnEnd",
          description: "Advantage on the first melee attack before the end of the turn. Without midi-qol or AC5e it lasts for every melee attack this turn.",
        },
      },
    ];
  }

}
