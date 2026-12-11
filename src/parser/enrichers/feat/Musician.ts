import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * 2024 Musician origin feat. Encouraging Song: as you finish a Short or Long Rest, up to your
 * Proficiency Bonus of allies who hear you gain Heroic Inspiration. A rest-activated utility, with
 * a long rest forward, so the rest card offers it. Instrument Training is DDB's proficiencies.
 */
export default class Musician extends DDBEnricherData {

  static SONG_ID = "utilityEncSong01";

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      // fixed so the long rest forward can point at it
      id: Musician.SONG_ID,
      name: "Encouraging Song",
      activationType: "shortRest",
      activationCondition: "As you finish a Short or Long Rest, play a song on a Musical Instrument you're proficient with",
      targetType: "ally",
      noConsumeTargets: true,
      data: {
        target: targetPatch({
          type: "ally",
          count: "@prof",
          choice: true,
          special: "Allies who hear the song gain Heroic Inspiration",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      DDBEnricherData.longRestForward({
        targetId: Musician.SONG_ID,
        name: "Encouraging Song",
        condition: "As you finish a Long Rest",
      }),
    ];
  }

}
