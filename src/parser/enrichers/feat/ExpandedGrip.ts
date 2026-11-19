import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Grim Hollow Expanded Grip. Zealous Grasp is DDB's action (see ZealousGrasp). DDB's advantage on
 * saves to keep hold of what you carry is restricted and emits nothing; with AC5e it is an opt-in
 * on Strength saves. One-Handed Grip stays description.
 */
export default class ExpandedGrip extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Zealous Grasp: Advantage",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "optin; ability.str; name=Zealous Grasp; description=A saving throw to maintain your grip",
            20,
            "flags.automated-conditions-5e.save.advantage",
          ),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Advantage on saving throws to maintain your grip.",
        },
      },
    ];
  }

}
