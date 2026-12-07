import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Torpedo Ammunition (The Griffon's Saddlebag: Book One), every ammunition record: its range rules apply
 * when it is fired, so DDB's Action utility becomes a passive note (as Void Ammunition's Shadow Shot).
 * Neither the underwater exemption nor the halved ranges out of water can be detected, so both are
 * applied by hand.
 */
export default class TorpedoAmmunition extends DDBEnricherData {

  override get activity(): IDDBActivityData | null {
    return {
      name: "Spiral Flight",
      activationType: "special",
      activationCondition: "Fired underwater: ignore the normal drawbacks of underwater combat. Fired out of water: the attack's normal and long ranges are halved",
      overrideActivation: true,
      noConsumeTargets: true,
      data: { range: { value: null, units: "self", special: "", override: true } },
    };
  }

}
