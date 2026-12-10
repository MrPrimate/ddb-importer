import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Birdcage of Innocuousness (Northlands Sagas): a creature with a Fly Speed that enters the cage makes
 * a DC 14 Wisdom save, becoming docile until it leaves on a failure (a success lets it open the cage
 * from inside). A creature outside opens or closes it as a Bonus Action, and an action and the command
 * word swap the captive's appearance for a harmless songbird's illusion or back.
 */
export default class BirdcageOfInnocuousness extends DDBEnricherData {

  static CAGED = "Caged Flier";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: BirdcageOfInnocuousness.CAGED,
      activationType: "special",
      activationCondition: "When a creature with a Fly Speed enters the birdcage: on a failure it is docile until it leaves the cage; on a success it can open the cage from the inside and escape",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        save: { ability: ["wis"], dc: { calculation: "", formula: "14" } },
        range: { value: null, units: "spec", special: "The creature inside the birdcage", override: true },
        duration: specialDuration("Until it leaves the cage"),
        target: { override: true, affects: { type: "creature", count: "1", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Open or Close the Cage", {
        activationType: "bonus",
        condition: "A creature outside the cage opens or closes it",
      }),
      itemFeature("Songbird Illusion", {
        activationType: "action",
        condition: "A creature outside the cage speaks the command word: an illusion of a harmless songbird replaces the caged creature's appearance, or the illusion ends. The creature returns to its true appearance when it leaves the cage",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Birdcage of Innocuousness: Docile",
        activityMatch: BirdcageOfInnocuousness.CAGED,
        options: { transfer: false, durationSeconds: null, expiry: null, description: "Docile until it leaves the birdcage." },
      },
    ];
  }

}
