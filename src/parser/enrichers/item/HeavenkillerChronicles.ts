import ReusableHandout from "./_ReusableHandout";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Heavenkiller Chronicles (Where Evil Lives): after 50 hours of study, attacks that hit a Celestial
 * deal an extra 2d8 (DDB's untyped damage). The parsed damage becomes that trigger and spends nothing;
 * the other benefits stay in the description.
 */
export default class HeavenkillerChronicles extends ReusableHandout {

  override get activity(): IDDBActivityData {
    return {
      name: "Celestial Bane",
      noConsumeTargets: true,
      activationType: "special",
      activationCondition: "Once you have studied the tome for 50 hours: when you hit a Celestial with an attack",
      overrideActivation: true,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: { value: null, units: "spec", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

}
