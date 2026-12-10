import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Crown of Lies (Vecna: Eve of Ruin): while attuned, as an action, take the exact appearance and voice
 * of a creature you have seen at least once, no more than one size smaller or larger: your size and
 * speed become its own. The form lasts until you die, your attunement ends, or you use another action
 * to change form or return to your true one. Its random artifact properties are the DM's.
 */
export default class CrownOfLies extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Perfect Disguise",
      activationType: "action",
      activationCondition: "Look and feel like a creature you have seen at least once, up to one size smaller or larger; your size and speed become its own, and only a wish spell reveals you",
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        duration: specialDuration("Until you die, your attunement ends, or you transform again"),
      },
    };
  }

}
