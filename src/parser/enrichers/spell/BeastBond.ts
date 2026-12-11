import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * The link rides the touched beast. With AC5e the beast's attacks gain advantage against a
 * creature within 5 feet of the caster (the token that applied the effect); the "that you can
 * see" clause and the line-of-sight limit on the link are left to the table.
 */
export default class BeastBond extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        target: targetPatch({
          type: "creature",
          count: "1",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Beast Bond",
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "checkDistance(opponentId, effectOriginTokenId) <= 5",
            20,
            "flags.automated-conditions-5e.attack.advantage",
          ),
        ],
        options: {
          description: "Telepathically linked to the caster. Advantage on attack rolls against any creature within 5 feet of the caster that the caster can see.",
        },
      },
    ];
  }

}
