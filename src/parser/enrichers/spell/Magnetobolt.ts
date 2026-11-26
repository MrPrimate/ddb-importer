import DDBEnricherData from "../data/DDBEnricherData";

/**
 * A hit forces a Strength save against being knocked prone, so the prone effect belongs to the
 * slot-free Save that follows the attack, not to the attack itself. Disadvantage for ferrous
 * creatures is left to the roll dialog.
 */
export default class Magnetobolt extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Magnetobolt: Prone",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.SAVE],
        statuses: ["Prone"],
        options: {
          durationSeconds: null,
          expiry: null,
        },
      },
    ];
  }

}
