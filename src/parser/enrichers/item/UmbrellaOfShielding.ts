import DDBEnricherData from "../data/DDBEnricherData";
import Umbrella from "./Umbrella";
import { itemActivity } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Umbrella of Shielding (Obojima: Tales from the Tall Grass): a +1 Umbrella, so it keeps Break Fall.
 * While wielding it and targeted by a ranged weapon attack, you can use your Reaction for a +5 bonus
 * to AC against that attack: Shield applies the bonus until the end of the current turn.
 */
export default class UmbrellaOfShielding extends Umbrella {

  static SHIELD = "Shield";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...super.additionalActivities,
      itemActivity(UmbrellaOfShielding.SHIELD, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        data: {
          duration: specialDuration("Against the triggering attack"),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: { type: "reaction", value: 1, condition: "When you are targeted by a ranged weapon attack while wielding the umbrella; remove the bonus once that attack is resolved" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Umbrella of Shielding",
        activityMatch: UmbrellaOfShielding.SHIELD,
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("+5", 20, "system.attributes.ac.bonus")],
        options: { transfer: false, durationSeconds: null, expiry: "turnEnd", description: "+5 AC against the triggering ranged weapon attack." },
      },
    ];
  }

}
