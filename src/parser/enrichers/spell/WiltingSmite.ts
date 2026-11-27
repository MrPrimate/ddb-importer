import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieActivityNames, hitDieDamageActivities } from "./_HitDiceSpell";

/**
 * Grim Hollow blood magic smite: two Hit Point Dice are spent with the slot and rolled as extra
 * Necrotic damage, one per die size, and the target loses its damage Resistances until the start of
 * the caster's next turn.
 */
export default class WiltingSmite extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return hitDieDamageActivities({ name: "Extra Necrotic Damage", count: 2, type: "necrotic", allowCritical: true })
      .map((activity) => ({ ...activity, build: { ...activity.build, noeffect: false } }));
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Wilting Smite",
        activitiesMatch: hitDieActivityNames("Extra Necrotic Damage"),
        options: {
          expiry: "sourceStart",
          description: "You lose your damage Resistances until the start of the caster's next turn.",
        },
        changes: [
          // an empty override leaves the set holding one blank entry, which matches no damage type
          DDBEnricherData.ChangeHelper.overrideChange("", 30, "system.traits.dr.value"),
        ],
      },
    ];
  }

}
