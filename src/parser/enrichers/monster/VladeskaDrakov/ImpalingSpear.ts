import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation, specialRange } from "../../data/ActivityShapes";

/**
 * "the target is impaled on Vladeska's spear. While impaled, the creature has the Restrained
 * condition and takes 3 (1d6) Piercing damage at the start of each of its turns. The target or a
 * creature within 5 feet of it can take an action to remove it": the hit applies the Restrained
 * condition until it is removed by hand. The parser's turn-start damage becomes a special
 * activation: only an impaled creature takes it, on its own turn, and a turnStart activation would
 * post dnd5e's combat reminder on Vladeska's.
 */
export default class ImpalingSpear extends _MonsterFeatureSupport {

  get impales(): boolean {
    return (/\bWhile impaled, the creature has the Restrained condition\b/i).test(this.text);
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.impales) return [];
    return [
      {
        name: `${this.key}: Impaled`,
        statuses: ["Restrained"],
        activityTypesMatch: ["attack"],
        options: {
          expiry: null,
          durationSeconds: null,
          description: "Impaled and Restrained, taking the spear's damage at the start of each of its turns, until the target or a creature within 5 feet of it takes an action to remove it.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    if (!this.impales) return;
    for (const activity of this.activities) {
      if (activity.activation?.type !== "turnStart") continue;
      activity.activation = specialActivation("At the start of each of the impaled creature's turns, while it is impaled");
      activity.range = specialRange("The impaled creature");
    }
  }

}
