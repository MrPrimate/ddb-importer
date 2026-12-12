import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Pot Lid (Obojima: Tales from the Tall Grass): a shield. When you take the Attack action with a
 * finesse or light melee weapon in one hand, you can use a Bonus Action to attack with the pot lid in
 * the other, dealing 1d4 Bludgeoning damage with no ability modifier unless it is negative. Bash is that
 * attack, a melee weapon attack on Strength rolling `1d4 + min(0, @mod)` (the parse had a bare Bonus
 * Action utility).
 */
export default class PotLid extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bash",
      activationType: "bonus",
      activationCondition: "When you take the Attack action with a finesse or light melee weapon held in your other hand",
      targetType: "creature",
      data: {
        attack: attackPatch({ ability: "str", type: "melee", classification: "weapon" }),
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ customFormula: "1d4 + min(0, @mod)", types: ["bludgeoning"] })] }),
        range: feetRange("5"),
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    };
  }

}
