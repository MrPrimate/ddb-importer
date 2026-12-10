import _Warlord from "./_Warlord";
import { activityRoll } from "../../data/ActivityShapes";

/**
 * Dancer's Presence level 3. After taking the Dodge action with no armor or shield, Distract,
 * Helpful Word, Urgent Orders or Rallying Mark can be used without spending a Leadership Die, as if
 * one die had been spent (free activities rolling one Leadership Die); and after any Dodge action,
 * Leadership Dice (up to the per-turn limit) grant that many Battlefield Presence attacks.
 */
export default class DancersDodge extends _Warlord {

  static CONDITION = "After you take the Dodge action with no armor or shield";

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get type(): IDDBActivityType | null {
    return this.isAction ? _Warlord.ACTIVITY_TYPES.UTILITY : _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isAction) return null;
    return {
      name: "Grant Attacks",
      activationType: "special",
      // unlike the free options, granting attacks has no armor or shield condition
      activationCondition: "After you take the Dodge action: one Battlefield Presence attack per Leadership Die",
      targetType: "ally",
      targetCount: "@scaling",
      noTemplate: true,
      ..._Warlord.spendDice({ scaling: true }),
    };
  }

  /** Overrides for a free option: no consumption, the Dodge condition, one die's worth. */
  static free(activationType: TActivationCost, extra: Partial<IDDBActivityData>): IDDBActivityData {
    return {
      activationType,
      activationCondition: DancersDodge.CONDITION,
      noConsumeTargets: true,
      noTemplate: true,
      ...extra,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    return [
      {
        init: { name: "Rallying Mark (no die)", type: _Warlord.ACTIVITY_TYPES.DAMAGE, id: "damageDanDodRM01" },
        build: {
          generateConsumption: false,
          generateDamage: true,
          damageParts: [_Warlord.basicDamagePart({ customFormula: _Warlord.DIE, types: _Warlord.allDamageTypes() })],
        },
        overrides: DancersDodge.free("bonus", { targetType: "enemy", targetCount: 1, rangeType: "ft", rangeValue: 60 }),
      },
      {
        init: { name: "Urgent Orders (no die)", type: _Warlord.ACTIVITY_TYPES.HEAL, id: "healDanDodUO0001" },
        build: {
          generateConsumption: false,
          generateHealing: true,
          healingPart: _Warlord.basicDamagePart({ customFormula: _Warlord.DIE, types: ["temphp"] }),
        },
        overrides: DancersDodge.free("bonus", { targetType: "ally", targetCount: 1, rangeType: "ft", rangeValue: 60 }),
      },
      {
        init: { name: "Helpful Word (no die)", type: _Warlord.ACTIVITY_TYPES.UTILITY, id: "utilDanDodHW0001" },
        build: { generateConsumption: false },
        overrides: DancersDodge.free("bonus", { targetType: "ally", targetCount: 1, rangeType: "ft", rangeValue: 30 }),
      },
      {
        init: { name: "Distract (no die)", type: _Warlord.ACTIVITY_TYPES.UTILITY, id: "utilDanDodDis001" },
        build: { generateConsumption: false },
        overrides: DancersDodge.free("bonus", {
          targetType: "enemy",
          targetCount: 1,
          rangeType: "ft",
          rangeValue: 30,
          data: {
            roll: activityRoll({ formula: _Warlord.DIE, name: "Attack Roll Penalty" }),
          },
        }),
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Rallying Mark",
        activityMatch: "Rallying Mark (no die)",
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "The next ally to roll damage against this creature before the start of the warlord's next turn adds the die to the damage and regains Hit Points equal to the die rolled.",
        },
      },
      {
        name: "Distracted",
        activityMatch: "Distract (no die)",
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "Attacks against creatures other than the warlord, while the warlord is within reach, subtract the warlord's Leadership Die.",
        },
      },
    ];
  }

}
