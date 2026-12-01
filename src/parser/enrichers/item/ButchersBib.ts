import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Butcher's Bib (Explorer's Guide to Wildemount): while worn, once per turn you can reroll a melee
 * weapon attack's damage dice (using the second total), and weapon attacks that deal slashing damage
 * score a critical hit on a 19 or 20. AC5e lowers the threshold to 19 for slashing weapon attacks
 * (never raising a lower one, such as a Champion's); the reroll is by hand.
 */
export default class ButchersBib extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Butcher's Bib",
        options: {
          transfer: true,
          description: "Once per turn when you roll damage for a melee weapon attack, you can reroll the weapon's damage dice and must use the second total. Your weapon attacks that deal slashing damage score a critical hit on a roll of 19 or 20.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "set=min(baseValue, 19); (actionType.mwak || actionType.rwak) && damageTypes.slashing",
            20,
            "flags.automated-conditions-5e.attack.criticalThreshold",
          ),
        ],
      },
    ];
  }

}
