import Generic from "./Generic";
import { limitedUses } from "../data/ActivityShapes";

/**
 * Heroes of Faerûn Zhentarim Tactics. Retaliate and Versatile Merc are DDB's actions, routed here
 * by name. Retaliate's Opportunity Attack takes your Reaction. Versatile Merc is chosen when you
 * finish a Long Rest, so it is a free `longRest` activation (it shows on the rest card) rather
 * than a use of the feat; the chosen skill's Expertise lasts until your next Long Rest.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class ZhentarimTactics extends Generic {

  static RETALIATE = "Retaliate";

  static VERSATILE_MERC = "Versatile Merc: Assign Expertise";

  override get activity(): IDDBActivityData | null {
    switch (this.name) {
      case ZhentarimTactics.RETALIATE:
        return {
          activationType: "reaction",
          activationCondition: "Immediately after a creature within 5 feet of you hits you with a melee attack: make an Opportunity Attack against it",
        };
      case ZhentarimTactics.VERSATILE_MERC:
        return {
          activationType: "longRest",
          activationCondition: "Choose a skill you have proficiency in: Expertise in it until you finish your next Long Rest",
          targetType: "self",
          noConsumeTargets: true,
        };
      default:
        return null;
    }
  }

  // the only use DDB gives the feat is Versatile Merc's, which a rest activation does not spend
  override get override(): IDDBOverrideData | null {
    if (this.isAction) return null;
    return {
      uses: limitedUses({ max: "" }),
    };
  }

}
