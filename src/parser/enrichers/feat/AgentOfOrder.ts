import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Planescape Agent of Order. Stasis Strike is DDB's save action, routed here by name: the extra
 * 1d8 force damage lands before the Wisdom save, so a successful save keeps the full damage and only
 * escapes the Restrained condition (DDB's action halved it). With AC5e, an opt-in once per turn
 * damage bonus on the feat adds the 1d8 to your own damage roll instead, spending one of the uses.
 * Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class AgentOfOrder extends Generic {

  static STASIS_STRIKE = "Agent of Order: Stasis Strike";

  override get activity(): IDDBActivityData | null {
    if (this.name !== AgentOfOrder.STASIS_STRIKE) return null;
    return {
      name: AgentOfOrder.STASIS_STRIKE,
      activationType: "special",
      activationCondition: "Once per turn, you damage a creature you can see within 60 feet",
      data: {
        damage: damagePatch({ onSave: "full" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Agent of Order: Stasis Strike (Automation)",
        ac5eOnly: true,
        options: {
          transfer: true,
          description: "Optional once per turn extra damage when you damage a creature you can see within 60 feet. Apply the Wisdom save rider manually.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            // the opt-in spends the feat's Proficiency Bonus uses, as the action does; `origin` would
            // hide it (importer transfer effects have no origin), and the action's own damage roll
            // already carries the 1d8
            `bonus=1d8[force]; usesCount=Item.${DDBEnricherData.ChangeHelper.SELF_IDENTIFIER}; oncePerTurn; optin; activity.name !== '${AgentOfOrder.STASIS_STRIKE}'`,
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }

}
