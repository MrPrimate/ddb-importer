import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * On a hit the target subtracts a d4 from the next attack roll or saving throw it makes before the
 * start of the gallows speaker's next turn: Bane's penalty, gone after that one roll.
 */
export default class ForetellingTouch extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    const C = _MonsterFeatureSupport.ChangeHelper;
    return [
      {
        name: "Foretelling Touch: Foretold",
        activityTypesMatch: ["attack"],
        options: {
          expiry: "sourceStart",
          description: "Subtract 1d4 from the next attack roll or saving throw made before the start of the gallows speaker's next turn. Without DAE, remove the effect after that roll.",
        },
        daeSpecialDurations: ["1Attack", "isSave"],
        changes: [
          C.signedAddChange("-1d4", 0, "system.rolls.attack.mwak.bonus"),
          C.signedAddChange("-1d4", 0, "system.rolls.attack.rwak.bonus"),
          C.signedAddChange("-1d4", 0, "system.rolls.attack.msak.bonus"),
          C.signedAddChange("-1d4", 0, "system.rolls.attack.rsak.bonus"),
          C.signedAddChange("-1d4", 20, "system.rolls.ability.save.bonus"),
        ],
      },
    ];
  }

}
