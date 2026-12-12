import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation, specialRange } from "../../data/ActivityShapes";

/**
 * Distortion Gaze: a failed Wisdom save leaves the creature disoriented until the start of its next
 * turn; the Dexterity save against falling prone comes when it first moves on its turn, so that save
 * is a special activation rather than the gaze's turn start, and the Prone it links lasts until the
 * creature stands. Averting eyes, and the save a creature makes on looking at the fear smith after
 * averting them, are by hand.
 */
export default class DistortionGaze extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    // the parser's Dexterity save beside it keeps its own name, so the Disoriented link stays on the gaze
    return { name: "Wisdom Save", primaryOnly: true };
  }

  // the parser's Prone took the Disoriented sentence's "until the start of its next turn"
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Prone",
        statuses: ["Prone"],
        activityMatch: "Dex Save",
      },
      {
        name: "Disoriented",
        activityMatch: "Wisdom Save",
        options: {
          expiry: "targetStart",
          description: "Can't take the Dash or Disengage action, and must succeed on a DC 16 Dexterity saving throw or fall prone when it first moves on its turn.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    for (const activity of this.activities) {
      if (activity.type !== "save" || [...(activity.save?.ability ?? [])].includes("wis")) continue;
      // the disoriented creature rolls it wherever the fear smith now is
      activity.range = specialRange("The disoriented creature");
      activity.activation = specialActivation("A disoriented creature moves for the first time on its turn");
    }
  }

}
