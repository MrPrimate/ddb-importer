import DDBEnricherData from "../data/DDBEnricherData";
import { attackPatch, damagePatch, durationPatch, rangePatch } from "../data/ActivityShapes";

/**
 * Heliana's Fearsome Flourisher, the "Fearsome Flourisher: Bonus Attack" DDB action: after the
 * Attack action with a nunchaku, one more melee attack with a d4 damage die. It uses the primary
 * attack's ability; a feat attack cannot follow the nunchaku's finesse choice, so this is the
 * Strength attack and the feat's own enricher adds the Dexterity one.
 */
export default class FearsomeFlourisherBonusAttack extends DDBEnricherData {

  static ACTIVATION_CONDITION = "You take the Attack action and attack with a nunchaku";

  /** The activity data for the nunchaku attack using `ability`. */
  static attackData(ability: T5eActivityAttackAbility): IDDBActivityData["data"] {
    return {
      range: rangePatch({ units: "ft", value: 5, override: true }),
      duration: durationPatch({ units: "inst", override: true }),
      attack: attackPatch({ ability, type: "melee", classification: "weapon" }),
      damage: damagePatch({
        parts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, bonus: "@mod", types: ["bludgeoning"] }),
        ],
      }),
    };
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "rollFeFlBoAtfNe0",
      name: "Bonus Attack (Strength)",
      activationType: "bonus",
      activationCondition: FearsomeFlourisherBonusAttack.ACTIVATION_CONDITION,
      targetType: "creature",
      targetCount: 1,
      noeffect: true,
      data: FearsomeFlourisherBonusAttack.attackData("str"),
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [];
  }

}
