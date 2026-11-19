import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cthulhu by Torchlight I Hid from the Terror, the "Shadowed Strike" DDB action. DDB gives it an
 * action activation, but it rides on an attack that would end your Invisible condition; it keeps
 * DDB's proficiency bonus uses per long rest.
 */
export default class ShadowedStrike extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "An attack you make would end your Invisible condition; you keep the condition",
    };
  }

}
