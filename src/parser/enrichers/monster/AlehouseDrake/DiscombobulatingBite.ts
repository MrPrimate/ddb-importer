import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Discombobulating Bite: a failed Charisma save leaves the target discombobulated until the end of
 * its next turn, which is Incapacitated plus random-direction movement (by hand).
 */
export default class DiscombobulatingBite extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Discombobulated",
        statuses: ["Incapacitated"],
        activityTypesMatch: ["save"],
        options: { expiry: "targetEnd", description: "Incapacitated, and when it moves, it moves in a random direction." },
      },
    ];
  }

}
