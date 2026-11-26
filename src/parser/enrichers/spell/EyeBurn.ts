import DDBEnricherData from "../data/DDBEnricherData";

/**
 * The attacker makes a Constitution save: Blinded until the end of the turn on a failure, or it
 * subtracts 1d4 from the triggering attack roll on a success (an effect that DAE removes after one
 * attack; without DAE it is removed by hand). The automatic successes (Blindsight,
 * immunity, the 24 hours after this spell) are left to the table.
 */
export default class EyeBurn extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Eye Burn: Blinded",
        statuses: ["Blinded"],
        options: {
          durationSeconds: null,
          expiry: "turnEnd",
        },
      },
      {
        name: "Eye Burn: Stung",
        onSave: true,
        options: {
          durationSeconds: null,
          expiry: "turnEnd",
          description: "On a successful save: subtract 1d4 from the triggering attack roll. Remove this effect after that attack.",
        },
        // only the triggering attack takes the penalty, not a later attack in the same turn
        daeSpecialDurations: ["1Attack"],
        changes: [
          DDBEnricherData.ChangeHelper.ruleBonusChange("attack", "-1d4"),
        ],
      },
    ];
  }

}
