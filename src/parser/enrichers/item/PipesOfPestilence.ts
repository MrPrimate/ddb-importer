import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { feetRange, specialDuration, targetPatch } from "../data/ActivityShapes";

/**
 * Pipes of Pestilence (Stranger Things: Welcome to the Hellfire Club): a Magic action summons a swarm
 * of corrupted rats in a space within 60 feet, friendly while you keep playing each round; then the
 * pipes rest until dawn (the use read from the text). The swarm's stat block is the book's, placed by hand; the parse
 * read the 60 feet as an area around you.
 */
export default class PipesOfPestilence extends DDBEnricherData {

  // playing on each round is a free Magic action, not another summoning
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Keep Playing", {
        activationType: "action",
        condition: "Each round while the swarm is summoned; it stays Friendly and under your control",
      }),
    ];
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Play the Pipes",
      noTemplate: true,
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "space",
          count: "1",
          choice: false,
          special: "An unoccupied space for the swarm of corrupted rats",
          override: true,
        }),
        duration: specialDuration("While you play the pipes each round as a Magic action"),
      },
    };
  }

}
