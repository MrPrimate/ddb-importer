import DDBEnricherData from "../data/DDBEnricherData";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Force Gauntlet (The Griffon's Saddlebag: Book One): 5 charges, 1d4 + 1 back at dawn (DDB's). When
 * you hit with a melee attack using a weapon in its hand or an Unarmed Strike with it, a charge adds
 * 2d6 Force damage and a DC 15 Strength save: on a failure the target is pushed 10 feet from you, on a
 * success you are pushed 10 feet from it (Force Strike, the damage on either result). A target two or
 * more sizes larger than you succeeds automatically.
 */
export default class ForceGauntlet extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Force Strike",
      activationType: "special",
      activationCondition: "You hit with a melee attack using a weapon in the gauntlet's hand or an Unarmed Strike with it: on a failure the target is pushed 10 feet away from you; on a success you are pushed 10 feet away from it. A target two or more sizes larger than you succeeds automatically",
      overrideActivation: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      data: {
        range: { value: null, units: "spec", special: "The target hit", override: true },
        damage: { onSave: "full" },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
