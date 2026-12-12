import DDBEnricherData from "../data/DDBEnricherData";
import { activityRange, attackPatch, damagePatch, instantDuration } from "../data/ActivityShapes";

/**
 * Ballista, Goblin (Faster, Purple Worm! Everybody Dies, Vol. 1): a mounted crossbow (a Large object,
 * AC 15, 30 HP) that takes an action to load and an action to aim before an action fires it. The
 * Hexer Bolt is an attack at +6, range 80/320 feet, for 2d10 piercing and 1d8 + 3 psychic (DDB's parse
 * rolled the damage with no attack).
 */
export default class BallistaGoblin extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hexer Bolt",
      activationType: "action",
      activationCondition: "The ballista is loaded (an action) and aimed (an action)",
      overrideActivation: true,
      flatAttack: "6",
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      data: {
        attack: attackPatch({ ability: "none", type: "ranged", classification: "weapon" }),
        // an activity range has no long range, so it goes in the special text
        range: activityRange({ units: "ft", value: "80", special: "Long range 320 feet, with Disadvantage" }),
        duration: instantDuration(),
        damage: damagePatch({
          includeBase: false,
          parts: [
            DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["piercing"] }),
            DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "3", types: ["psychic"] }),
          ],
        }),
      } as Partial<I5eActivity>,
    };
  }

}
