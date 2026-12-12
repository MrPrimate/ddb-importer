import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { emptyTargetTemplate, targetPatch } from "../../data/ActivityShapes";

/**
 * Healing Tonic: the tonic heals one willing creature within 5 feet; the parser reads "within 5 feet
 * of it" as an area around the millitaur.
 */
export default class HealingTonic extends _MonsterFeatureSupport {

  override async cleanup(): Promise<void> {
    await super.cleanup();
    for (const activity of this.activities) {
      if (activity.type !== "heal") continue;
      activity.target = targetPatch({ override: true, type: "creature", count: "1", special: "A willing creature", template: emptyTargetTemplate() });
    }
  }

}
