import _MonsterFeatureSupport from "../Generic/_MonsterFeatureSupport";
import { specialActivation, targetPatch } from "../../data/ActivityShapes";

/**
 * Encourage Dreams: the Charisma save targets up to three unconscious creatures; a target that
 * succeeds regains hit points and chooses to stay unconscious or wake, so the parser's heal is a
 * special activation for each target that succeeded; the save already spent the recharge.
 */
export default class EncourageDreams extends _MonsterFeatureSupport {

  override get activity(): IDDBActivityData {
    return {
      primaryOnly: true,
      data: {
        target: targetPatch({ override: true, type: "creature", count: "3", special: "Unconscious creatures the sandman can see" }),
      },
    };
  }

  override async cleanup(): Promise<void> {
    await super.cleanup();
    for (const activity of this.activities) {
      if (activity.type !== "heal") continue;
      activity.activation = specialActivation("A target succeeds on the saving throw (it can choose to remain unconscious or awaken)");
      foundry.utils.setProperty(activity, "target.affects", targetPatch({ type: "creature", count: "1" }).affects);
    }
  }

}
