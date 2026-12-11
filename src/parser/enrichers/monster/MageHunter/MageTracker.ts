import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A spellcaster that fails the save is marked for 1 hour: it can't hide from the hunter, gains no
 * benefit from being invisible against it, and the hunter knows its distance and direction. The
 * mark is a timed reminder effect; the save's area holds every creature, so the GM targets only
 * the ones that can cast spells.
 */
export default class MageTracker extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Mage Tracker: Marked",
        activityTypesMatch: ["save"],
        options: {
          durationSeconds: this.seconds(this.text),
          description: "Marked by the mage hunter: it can't become hidden from the hunter, gains no benefit from the invisible condition against it, and the hunter knows its distance and direction while they share a plane.",
        },
      },
    ];
  }

}
