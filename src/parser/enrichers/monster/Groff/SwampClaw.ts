import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";

/**
 * A Medium or smaller target that fails the save is engulfed: it can't breathe, is restrained, and
 * takes the Poison damage at the start of each of its turns (the parser's turn-start activity) until
 * a repeat save at the end of its turn frees it.
 */
export default class SwampClaw extends _MonsterFeatureSupport {

  override get effects(): IDDBEffectHint[] {
    if (!(/\bengulfed\b/i).test(this.text)) return [];
    return [
      {
        name: "Swamp Claw: Engulfed",
        statuses: ["Restrained"],
        activityTypesMatch: ["save"],
        options: {
          description: "Engulfed by the groff: it can't breathe, is restrained, moves with the groff, and takes the Poison damage at the start of each of its turns. It repeats the saving throw at the end of each of its turns, escaping to the nearest unoccupied space on a success.",
        },
      },
    ];
  }

}
