import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch } from "../data/ActivityShapes";

/**
 * Until the end of the caster's next turn each target is immune to the Prone condition, and one
 * already Prone (and not Restrained) stands up, which the effect's description says. One more
 * target at character levels 5, 11 and 17 (`@scaling.increase` is the cantrip's tier for any caster).
 */
export default class CantTrip extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          type: "willing",
          count: "1 + @scaling.increase",
          choice: false,
          special: "",
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Can't Trip: Sure Footed",
        options: {
          expiry: "sourceEnd",
          description: "You are immune to the Prone condition until the end of the caster's next turn. If you were Prone and not Restrained when the spell was cast, you stand up.",
        },
        changes: [
          DDBEnricherData.ChangeHelper.conditionImmunityChange("prone"),
        ],
      },
    ];
  }

}
