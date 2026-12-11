import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/** The horror's psychic wave incapacitates each creature that fails, until the end of its next turn. */
export default class BeguilingHex extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Beguiling Hex: Incapacitated",
        statuses: ["Incapacitated"],
        activityTypesMatch: ["save"],
        options: { expiry: "targetEnd" },
      },
    ];
  }

}
