import _Dreadlord from "./_Dreadlord";
import { activityRoll } from "../../data/ActivityShapes";

/**
 * Dreadlord's Presence level 3. Each Leadership Die spent earns a Demoralization Die of the same
 * size, kept until a minute passes without earning or spending one. The feature's uses count the
 * dice held: they start empty, the DDB action gains them (a negative spend, as many as the
 * Leadership Dice spent) and the three options spend them. A rest clears any left; the one-minute
 * expiry (a minute without earning or spending one) is manual.
 */
export default class DemoralizationDice extends _Dreadlord {

  override get useDefaultAdditionalActivities(): boolean {
    return !this.isAction;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Dreadlord.ACTIVITY_TYPES.UTILITY : _Dreadlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      activationType: "special",
      activationCondition: "You spend Leadership Dice",
      targetType: "self",
      rangeSelf: true,
      noConsumeTargets: true,
      additionalConsumptionTargets: [
        {
          type: "itemUses",
          target: _Dreadlord.DEMORALIZATION_POOL,
          value: "-1",
          scaling: { mode: "amount", formula: "-1" },
        },
      ],
      // Fear (3 dice over the limit) and Stand Defiant (uncapped) can spend more than the limit
      addConsumptionScalingMax: "@scale.warlord.leadership-dice.number",
      data: {
        roll: activityRoll({ formula: "", visible: false }),
      },
    };
  }

  override get override(): IDDBOverrideData | null {
    if (this.isAction) return null;
    // spent must equal max for an empty pool (dnd5e adds a gain to spent unclamped), so a character
    // import takes its numeric level; the munched copy keeps the formula and starts at 20, settling
    // on the first rest. The dice last a minute at most, so a re-import starts empty again.
    const level = this.warlordLevel;
    return {
      uses: {
        max: level === null ? _Dreadlord.WARLORD_LEVEL : `${level}`,
        spent: level ?? 20,
        recovery: [
          { period: "sr", type: "loseAll", formula: undefined },
        ],
      },
    };
  }

}
