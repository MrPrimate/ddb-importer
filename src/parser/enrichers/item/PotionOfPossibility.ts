import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Potion of Possibility (Explorer's Guide to Wildemount): drinking it grants two Fragments of
 * Possibility for 8 hours or until used, each adding a d20 to a roll as the Luxon Beacon's fragment
 * does. The fragments are spent by hand.
 */
export default class PotionOfPossibility extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Drink",
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Fragments of Possibility",
        options: {
          transfer: false,
          durationSeconds: 28800,
          description: "You have two Fragments of Possibility. When you make an attack roll, an ability check or a saving throw, you can expend a fragment to roll an additional d20 and choose which d20 to use. Alternatively, when an attack roll is made against you, you can expend one to roll a d20 and choose between yours and the attacker's. Roll after Advantage or Disadvantage is applied. While you have one, you can't gain another Fragment of Possibility from any source.",
        },
      },
    ];
  }

}
