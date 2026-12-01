import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Coin of Delving (Explorer's Guide to Wildemount): the coin sheds dim light in a 5-foot radius, and
 * chimes when dropped more than 5 feet so a listener can tell the distance it fell. The light is a
 * transfer effect for whoever carries it; the chime stays in the description.
 */
export default class CoinOfDelving extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      noTemplate: true,
      targetSelf: true,
      rangeSelf: true,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Coin of Delving: Light",
        options: {
          transfer: true,
          description: "The coin sheds dim light in a 5-foot radius.",
        },
        tokenChanges: [
          helper.upgradeChange(5, 20, "token.light.dim"),
          helper.overrideChange("#c87533", 20, "token.light.color"),
          helper.overrideChange("0.2", 20, "token.light.alpha"),
        ],
      },
    ];
  }

}
