import DDBEnricherData from "../data/DDBEnricherData";

/**
 * LotR Small Folk: Medium or larger attackers cannot gain advantage against you while you are not
 * incapacitated. With AC5e that is a no-advantage grant read from the attacker's size. Not
 * provoking opportunity attacks from them is left to the table. DDB's description activity is kept.
 */
export default class SmallFolk extends DDBEnricherData {

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // the same-name DDB action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    return [
      {
        name: "Small Folk",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          // on a grants flag the attacker rolls, so the feat's owner is the opponent
          DDBEnricherData.ChangeHelper.ac5eChange(
            "['med', 'lg', 'huge', 'grg'].includes(rollingActor.traits.size) && !opponentActor.statuses.incapacitated",
            20,
            "flags.automated-conditions-5e.grants.attack.noAdvantage",
          ),
        ],
      },
    ];
  }

}
