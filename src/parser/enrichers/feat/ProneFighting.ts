import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";

/**
 * D&D Beyond Drops Prone Fighting (Fighting Style feat). With AC5e, while you are Prone your attack
 * rolls lose Disadvantage and attack rolls against you from within 5 feet (the only ones Prone gives
 * Advantage) lose Advantage. AC5e cannot tell which source imposed a Disadvantage or Advantage, so
 * any other source is suppressed as well while you are Prone. DDB's description activity is kept.
 */
export default class ProneFighting extends Generic {

  override get effects(): IDDBEffectHint[] {
    // DDB's same-name action merges into the feat and would build the transfer effect twice
    if (this.isAction) return [];
    return [
      {
        name: "Prone Fighting",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("rollingActor.statuses.prone", 20, "flags.automated-conditions-5e.attack.noDisadvantage"),
          DDBEnricherData.ChangeHelper.ac5eChange(
            "opponentActor.statuses.prone && distance <= 5",
            20,
            "flags.automated-conditions-5e.grants.attack.noAdvantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "While you are Prone, the Prone condition doesn't give you Disadvantage on attack rolls or give attack rolls against you Advantage.",
        },
      },
    ];
  }

}
