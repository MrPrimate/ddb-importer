import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Invincible's Reins (World of Warcraft: Icecrown Citadel): 3 charges, 1d3 at dawn, and Find Steed
 * (level 5) for 1 charge (DDB's). The steed is Invincible, an Undead horse whose Otherworldly Slam
 * deals necrotic damage; its Ghostly Stride is the steed's own Bonus Action, which DDB's parse made a
 * charge-spending Bonus Action of the reins. The rider also takes the 1d10 force for ending a turn
 * inside an object, so DDB's damage stays as that roll, spending nothing. The steed's changes are
 * made on the summoned actor by hand.
 */
export default class InvinciblesReins extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Ghostly Stride: Inside an Object",
      activationType: "special",
      activationCondition: "The steed and its rider end their turn inside an object after the steed's Ghostly Stride (Bonus Action, once per Long Rest): each takes the damage",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { count: "", type: "self", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["force"] })] },
      },
    };
  }

}
