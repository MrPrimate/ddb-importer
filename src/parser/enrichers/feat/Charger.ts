import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Charger. 2014: after taking the Dash action, a Bonus Action melee weapon attack (or Shove) made
 * after moving 10+ feet in a straight line deals +5 damage. 2024: once per turn, a melee hit made
 * as part of the Attack action after moving 10+ feet straight toward the target deals +1d8 damage.
 * The damage activity is the manual claim in both rulesets. Only the 2024 bonus is a plain movement
 * check, so only it gets the AC5e effect; 2014's also needs the Dash and the Bonus Action.
 */
export default class Charger extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "enemy",
      activationType: "special",
      activationCondition: this.is2014
        ? "You hit with the Bonus Action melee weapon attack after taking the Dash action and moving at least 10 feet in a straight line"
        : "You hit with a melee attack as part of the Attack action after moving at least 10 feet in a straight line toward the target (once per turn)",
      data: {
        name: "Charge Damage",
        damage: damagePatch({
          parts: [
            this.is2014
              ? DDBEnricherData.basicDamagePart({ bonus: "5", types: DDBEnricherData.allDamageTypes() })
              : DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, types: DDBEnricherData.allDamageTypes() }),
          ],
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.is2014) return [];
    return [
      {
        // AC5e automates the bonus after 10+ ft of straight movement; the
        // damage activity above remains as the manual claim otherwise
        name: "Charger",
        ac5eOnly: true,
        options: {
          transfer: true,
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(
            "bonus=1d8; actionType.mwak && movementLastSegment >= 10",
            20,
            "flags.automated-conditions-5e.damage.bonus",
          ),
        ],
      },
    ];
  }

}
