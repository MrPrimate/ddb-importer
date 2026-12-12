import Detect from "../Generic/Detect";
import { activityCheck } from "../../data/ActivityShapes";

/**
 * Reya's Keen Eye: "can make Wisdom (Perception) checks as a bonus action", a Perception check on
 * the tracker itself that keeps the parsed bonus action. DDB runs Spellcasting into the same text,
 * so the check is not read from it.
 */
export default class ReyasKeenEye extends Detect {

  override get skillCheck(): I5eActivityCheck | null {
    return activityCheck({ ability: "wis", associated: ["prc"] });
  }

}
