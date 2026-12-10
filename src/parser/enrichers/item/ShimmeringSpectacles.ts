import DDBEnricherData from "../data/DDBEnricherData";
import { selfRange } from "../data/ActivityShapes";

/**
 * Shimmering Spectacles (The Griffon's Saddlebag: Book Two): a bonus action makes them shine, shedding
 * bright light in a 5-foot radius and hiding your eyes until the end of your turn (a light effect on
 * your token). DDB's utility, a 5-foot area, is replaced.
 */
export default class ShimmeringSpectacles extends DDBEnricherData {

  static SHINE = "Shine";

  override get activity(): IDDBActivityData {
    return {
      name: ShimmeringSpectacles.SHINE,
      activationType: "bonus",
      targetType: "self",
      noTemplate: true,
      data: {
        range: selfRange(),
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Shimmering Spectacles: Shine",
        activityMatch: ShimmeringSpectacles.SHINE,
        tokenChanges: [
          helper.upgradeChange(5, 20, "token.light.bright"),
          helper.upgradeChange(5, 20, "token.light.dim"),
        ],
        options: {
          transfer: false,
          expiry: "turnEnd",
          description: "The glasses shed bright light in a 5-foot radius and obscure your eyes until the end of your turn.",
        },
      },
    ];
  }

}
