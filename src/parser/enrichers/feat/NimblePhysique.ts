import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Nimble Physique. Dodgy is DDB's action (see Dodgy). With AC5e, Slippery suppresses
 * Disadvantage on your attacks and Advantage on attacks against you while you are Grappled or
 * Restrained; the text removes both outright, so suppressing every source is the rule as written.
 */
export default class NimblePhysique extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Slippery",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "rollingActor.statuses.grappled || rollingActor.statuses.restrained",
            20,
            "flags.automated-conditions-5e.attack.noDisadvantage",
          ),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "opponentActor.statuses.grappled || opponentActor.statuses.restrained",
            20,
            "flags.automated-conditions-5e.grants.attack.noAdvantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you are Grappled or Restrained, your attacks don't have Disadvantage and attacks against you don't have Advantage.",
        },
      },
    ];
  }

}
