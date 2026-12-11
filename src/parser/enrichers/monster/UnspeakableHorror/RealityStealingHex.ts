import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A failed save deafens the creature until the end of its next turn; one failed by 5 or more also
 * blinds it for as long.
 */
export default class RealityStealingHex extends _MonsterFeatureSupport {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Reality-Stealing Hex: Deafened",
        statuses: ["Deafened"],
        activityTypesMatch: ["save"],
        options: { expiry: "targetEnd" },
      },
      {
        name: "Blinded (fails by 5 or more)",
        statuses: ["Blinded"],
        activityTypesMatch: ["save"],
        options: { expiry: "targetEnd", description: "Only for a creature whose saving throw failed by 5 or more." },
      },
    ];
  }

}
