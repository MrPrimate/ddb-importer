import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Bloodvenom Blade (World of Warcraft: Icecrown Citadel): +3 and an extra 2d6 poison on a hit
 * (DDB's); the creature hit is Poisoned until the start of your next turn.
 */
export default class BloodvenomBlade extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Bloodvenom Blade: Poisoned",
        activityTypesMatch: [DDBEnricherData.ACTIVITY_TYPES.ATTACK],
        statuses: ["Poisoned"],
        options: { transfer: false, durationSeconds: 6, expiry: "sourceStart", description: "Poisoned by the Bloodvenom Blade until the start of the wielder's next turn." },
      },
    ];
  }

}
