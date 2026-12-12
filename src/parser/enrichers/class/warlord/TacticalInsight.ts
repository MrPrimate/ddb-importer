import _Warlord from "./_Warlord";
import { activityRoll, damagePatch } from "../../data/ActivityShapes";

/**
 * Tactician's Presence level 3. A Bonus Action Intelligence (Investigation) check contested by the
 * target's Charisma (Deception) against a creature within 60 feet; on a success the warlord picks
 * one effect (two with Multilayered Tactics). Determine Attack, Predict Movement (the simplified
 * 10 foot reduction the book allows) and Outwit Response are effects to apply from the card;
 * Expose Weakness is played by hand.
 *
 * Also shapes DDB's copies, routed here by NAME_HINT_INCLUDES: Tactical Flexibility (as an
 * action) and Tactical Strike (the 2d6 added to the next damage roll against the creature).
 */
export default class TacticalInsight extends _Warlord {

  get isStrike(): boolean {
    return this.variant === "Tactical Strike";
  }

  /**
   * DDB ships the Tactical Strike copy twice (with the action and Bonus Action Tactical Insight);
   * as a rider they are the same 2d6, so the action copy builds nothing.
   */
  get isDuplicateStrike(): boolean {
    const ddbActivation = foundry.utils.getProperty(this.ddbParser?.ddbDefinition ?? {}, "activation.activationType");
    return this.isStrike && this.isAction && ddbActivation === 1;
  }

  override get type(): IDDBActivityType | null {
    if (this.isDuplicateStrike) return _Warlord.ACTIVITY_TYPES.NONE;
    return this.isStrike ? _Warlord.ACTIVITY_TYPES.DAMAGE : _Warlord.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData | null {
    if (this.isDuplicateStrike) return null;
    if (this.isStrike) {
      return {
        activationType: "special",
        activationCondition: "The next damage roll by you or an ally, before the start of your next turn, against a creature you succeeded on Tactical Insight against",
        targetType: "enemy",
        targetCount: 1,
        noTemplate: true,
        rangeType: "spec",
        data: {
          damage: damagePatch({
            onSave: "none",
            parts: [_Warlord.basicDamagePart({ number: 2, denomination: 6, types: _Warlord.allDamageTypes() })],
          }),
        },
      };
    }
    return {
      activationType: this.optionActivation,
      targetType: "enemy",
      targetCount: 1,
      noTemplate: true,
      rangeType: "ft",
      rangeValue: 60,
      data: {
        roll: activityRoll({ formula: "1d20 + @skills.inv.total", name: "Investigation (contested by Deception)" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isStrike) return [];
    return [
      {
        name: "Tactical Insight: Determine Attack",
        ...(this.isAction ? { activityMatch: this.data.name } : {}),
        options: {
          transfer: false,
          description: "Disadvantage on the next attack roll against a creature that can see or hear the warlord. Without DAE or AC5e, delete the effect after that attack.",
        },
        changes: [_Warlord.ChangeHelper.ruleDisadvantageChange("attack")],
        ac5eChanges: [_Warlord.ChangeHelper.ac5eChange("once; 1", 20, "flags.automated-conditions-5e.attack.disadvantage")],
        daeSpecialDurations: ["1Attack"],
      },
      {
        name: "Tactical Insight: Predict Movement",
        ...(this.isAction ? { activityMatch: this.data.name } : {}),
        options: {
          transfer: false,
          expiry: "targetEnd",
          description: "If it moves anywhere other than where the warlord predicted on its next turn, its Speed is reduced by 10 feet.",
        },
        changes: [
          // every speed, never below 0
          _Warlord.ChangeHelper.movementBonusChange("-10"),
        ],
      },
      {
        name: "Tactical Insight: Outwit Response",
        ...(this.isAction ? { activityMatch: this.data.name } : {}),
        options: {
          transfer: false,
          expiry: "targetEnd",
          description: "Can't take Reactions until the end of its next turn.",
        },
        midiChanges: [_Warlord.ChangeHelper.midiNoReactionsChange()],
        ac5eChanges: [_Warlord.ChangeHelper.ac5eNoReactionsChange()],
      },
    ];
  }

}
