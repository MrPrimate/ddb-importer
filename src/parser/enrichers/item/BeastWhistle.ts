import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Beast Whistle (Humblewood Tales): blowing it tells every Beast within 100 feet that hears it where
 * you are. It is reusable (DDB's parse spent the whistle), and the 24 hours DDB took as its duration
 * are the training a friendly Beast needs to follow coded signals.
 */
export default class BeastWhistle extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Blow the Whistle",
      activationType: "action",
      activationCondition: "Each Beast within 100 feet that hears it knows your distance and direction. A friendly Beast trained with the whistle for at least 24 hours follows coded instructions",
      overrideActivation: true,
      noConsumeTargets: true,
      // centred on you and applying nothing, so no area to place
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

}
