import ReusableHandout from "./_ReusableHandout";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Star Map of Creation (Where Evil Lives): a minute of study reads an omen, as often as you like; the
 * GM rolls in secret for a random reading after the first in 24 hours. Reading it spends nothing.
 */
export default class StarMapOfCreation extends ReusableHandout {

  override get activity(): IDDBActivityData {
    return {
      name: "Read an Omen",
      noConsumeTargets: true,
      activationType: "minute",
      activationValue: 1,
      activationCondition: "If proficient in Arcana or Nature: an omen (good, bad, mixed or none, the GM's choice) about a course of action you plan within the next 30 minutes; each reading after the first in 24 hours has a cumulative 25 percent chance of being random",
      overrideActivation: true,
      targetSelf: true,
      noTemplate: true,
      data: {
        duration: instantDuration(),
      },
    };
  }

}
