import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Prone Defense. With AC5e, while you are Prone your attacks lose Disadvantage and
 * attacks from within 5 feet of you lose Advantage; the text removes both outright, so suppressing
 * every source is the rule as written. Hop Up stays description.
 */
export default class ProneDefense extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone Defense",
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
          description: "While you are Prone, you don't have Disadvantage on attack rolls, and an attack roll against you from within 5 feet doesn't have Advantage.",
        },
      },
    ];
  }

}
