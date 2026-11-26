import DDBEnricherData from "../data/DDBEnricherData";

export default class SanctumOfTheShepherd extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Sanctum of the Shepherd",
        options: {
          // the rest of the 24 hours after an 8-hour Long Rest begun as the spell was cast
          durationSeconds: 57600,
          description: "Apply to the chosen creatures that finish a Long Rest in the Sphere. They gain a +1 bonus to AC for the remainder of the 24 hours; the duration assumes an 8-hour rest begun as the spell was cast, so set it to what is left of the 24 hours if the rest started later or was shorter.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.signedAddChange("1", 20, "system.attributes.ac.bonus"),
        ],
      },
    ];
  }

}
