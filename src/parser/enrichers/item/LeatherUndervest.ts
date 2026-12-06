import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Leather Undervest (Vampire: The Masquerade: Bound by Blood): worn under any armor, it reduces the
 * Piercing damage of an attack that hits you by 2 (a damage modification while it is equipped, which
 * dnd5e applies to Piercing damage from any source; disable it by hand before non-attack damage).
 * The Dexterity cap of 3 and the Disadvantage on Intelligence (Medicine) checks to stake you are
 * described. DDB's parse made wearing it spend the item.
 */
export default class LeatherUndervest extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Wear",
      activationType: "special",
      activationCondition: "Worn under clothing or any armor",
      overrideActivation: true,
      noConsumeTargets: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Leather Undervest",
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("-2", 20, "system.traits.dm.amount.piercing")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "Piercing damage dealt to you by an attack that hits you is reduced by 2 (this effect reduces Piercing damage from any source: disable it before applying Piercing damage that isn't from an attack). Your Dexterity modifier counts for no more than 3 toward your AC, and Intelligence (Medicine) checks to stake you in the heart have Disadvantage.",
        },
      },
    ];
  }

}
