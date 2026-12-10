import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Frying Pan (Obojima: Tales from the Tall Grass): while wielding it, a Bonus Action gives +1 AC
 * until the end of your next turn, not while wielding a shield. The weapon attack stands; Guard
 * applies the bonus, ending at the end of your next turn (dnd5e skips the turn it was applied on).
 */
export default class FryingPan extends DDBEnricherData {

  static GUARD = "Guard";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity(FryingPan.GUARD, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        noeffect: false,
        data: {
          duration: specialDuration("Until the end of your next turn"),
        } as Partial<I5eActivity>,
      }, {
        activationOverride: { type: "bonus", value: 1, condition: "While wielding the frying pan and no shield" },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Frying Pan Guard",
        activityMatch: FryingPan.GUARD,
        changes: [DDBEnricherData.ChangeHelper.unsignedAddChange("+1", 20, "system.attributes.ac.bonus")],
        options: { transfer: false, durationSeconds: null, expiry: "targetEnd", description: "+1 AC until the end of your next turn." },
      },
    ];
  }

}
