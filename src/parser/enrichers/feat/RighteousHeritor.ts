import Generic from "./Generic";
import { rollPatch } from "../data/ActivityShapes";

/**
 * Planescape Righteous Heritor. Soothe Pain is DDB's reaction, routed here by name: it reduces the
 * damage you or a creature within 30 feet takes by 1d10 + your Proficiency Bonus (DDB's roll left
 * out the bonus). dnd5e has no damage reduction to apply, so, as Backlash, the reduction is a roll
 * on the card.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class RighteousHeritor extends Generic {

  static SOOTHE_PAIN = "Righteous Heritor: Soothe Pain";

  override get activity(): IDDBActivityData | null {
    if (this.name !== RighteousHeritor.SOOTHE_PAIN) return null;
    return {
      name: RighteousHeritor.SOOTHE_PAIN,
      activationType: "reaction",
      activationCondition: "You or a creature within 30 feet takes damage",
      data: {
        roll: rollPatch({ formula: "1d10 + @prof", name: "Damage Reduction" }),
      },
    };
  }

}
