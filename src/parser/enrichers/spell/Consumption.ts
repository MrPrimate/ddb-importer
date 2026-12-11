import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieDamageActivities } from "./_HitDiceSpell";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: one Hit Point Die is spent with the slot and rolled as Necrotic damage to
 * the target, with no save, one cast per die size. At the end of each of its turns the target makes
 * a Constitution save: a failure takes the die again (End of Turn Save, spending nothing), a success
 * ends the spell. The extra target of each higher slot is left to the table.
 */
export default class Consumption extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieDamageActivities({ name: "Cast Spell", count: 1, type: "necrotic" })
        .map((activity) => ({ ...activity, build: { ...activity.build, noeffect: false } })),
      ...hitDieDamageActivities({
        name: "End of Turn Save",
        count: 1,
        type: "necrotic",
        spend: false,
        save: "con",
        onSave: "none",
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "At the end of each of the target's turns; a success ends the spell",
        }),
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Consumption",
        activitiesMatch: hitDieActivityNames("Cast Spell"),
        options: {
          description: "At the end of each of your turns, make a Constitution saving throw. On a failure you take Necrotic damage equal to a roll of the expended Hit Point Die; on a success the spell ends.",
        },
      },
    ];
  }

}
