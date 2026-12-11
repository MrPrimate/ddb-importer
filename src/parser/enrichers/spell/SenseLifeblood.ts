import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieCastActivities, hitDieDamageActivities } from "./_HitDiceSpell";
import { SELF_TARGET } from "./_SlotFreeActivity";
import { activityActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: two Hit Point Dice are spent with the slot, one cast per die size, and
 * once per turn a hit on a Bloodied creature rolls those dice as extra Necrotic damage (Extra
 * Necrotic Damage, spending nothing). The longer concentration of higher slots is left to the table.
 */
export default class SenseLifeblood extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 2, target: SELF_TARGET }),
      ...hitDieDamageActivities({
        name: "Extra Necrotic Damage",
        count: 2,
        type: "necrotic",
        spend: false,
        allowCritical: true,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Once on each of your turns, you hit a Bloodied creature with a weapon, Unarmed Strike or spell attack",
        }),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The Bloodied creature",
          template: templatePatch(),
          override: true,
        }),
      }),
    ];
  }

}
