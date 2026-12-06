import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Mosshide Troll Belt (The Griffon's Saddlebag: Book Two): DDB's +2 Constitution (max 20). In combat
 * you regain 1d4 + 1 hit points at the start of your turn while below half your hit points (DDB's
 * heal, given its trigger: a conditional turn start is a special activation). Acid or fire damage
 * stops it for 1 hour, and dropping to 0 hit points until the next dawn.
 */
export default class MosshideTrollBelt extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Troll Regeneration",
      activationType: "special",
      activationCondition: "At the start of your turn in combat, if you have less than half your hit points left. It stops working for 1 hour after you take acid or fire damage, or until the next dawn if you drop to 0 hit points",
      overrideActivation: true,
      data: {
        duration: { value: "", units: "inst", special: "", override: true },
        range: { value: null, units: "self", special: "", override: true },
        target: { override: true, affects: { type: "self", count: "", choice: false, special: "" }, template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, prompt: false },
      },
    };
  }

}
