import DDBEnricherData from "../data/DDBEnricherData";
import { hitDieCastActivities, hitDieHealActivities } from "./_HitDiceSpell";
import { SELF_TARGET } from "./_SlotFreeActivity";
import { activityActivation } from "../data/ActivityShapes";

/**
 * Grim Hollow blood magic: five Hit Point Dice are spent with the slot, one cast per die size, and
 * once per turn a melee weapon or Unarmed Strike hit rolls those dice as healing for the caster
 * (Regain Hit Points, spending nothing).
 */
export default class SplatteringSmite extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...hitDieCastActivities({ count: 5, target: SELF_TARGET }),
      ...hitDieHealActivities({
        name: "Regain Hit Points",
        count: 5,
        spend: false,
        activation: activityActivation({
          type: "special",
          value: 1,
          condition: "Once on each of your turns, you hit a creature with a Melee weapon or Unarmed Strike",
        }),
        target: SELF_TARGET,
      }),
    ];
  }

}
