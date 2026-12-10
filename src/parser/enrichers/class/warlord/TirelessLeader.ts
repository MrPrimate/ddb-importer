import _Warlord from "./_Warlord";
import { activityRoll } from "../../data/ActivityShapes";

/**
 * Warlord level 20. Rallying Mark, Urgent Orders (and its Coordinated Movements form), Helpful Word
 * and Prepare for Battle can roll d4s instead of spending Leadership Dice: one activity each that
 * spends nothing and rolls as many d4s as picked, up to the per-turn limit, carrying the character's
 * Booming Shout range and Charismatic Leadership bonus. Tactical Flexibility's action use is played
 * from these. DDB's own roll action keeps a plain d4 roll.
 */
export default class TirelessLeader extends _Warlord {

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
      activationType: "special",
      targetType: "self",
      rangeSelf: true,
      noTemplate: true,
      noConsumeTargets: true,
      addConsumptionScalingMax: _Warlord.LIMIT,
      data: {
        roll: activityRoll({ formula: "(@scaling)d4", name: "Tireless d4s" }),
      },
    };
  }

  /** Free d4 scaling: no consumption target, the use dialog still asks how many dice. */
  static freeD4s(): Partial<IDDBActivityData> {
    return { noConsumeTargets: true, addConsumptionScalingMax: _Warlord.LIMIT };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (this.isAction) return [];
    const range = this.hasWarlordFeature("Booming Shout") ? 2 : 1;
    const charisma = this.hasWarlordFeature("Charismatic Leadership") ? " + @abilities.cha.mod" : "";
    return [
      {
        init: { name: "Rallying Mark (d4s)", type: _Warlord.ACTIVITY_TYPES.DAMAGE, id: "damageTireLeaRM1" },
        build: {
          generateConsumption: false,
          generateDamage: true,
          damageParts: [_Warlord.basicDamagePart({ customFormula: `(@scaling)d4${charisma}`, types: _Warlord.allDamageTypes() })],
        },
        overrides: {
          activationType: "bonus",
          targetType: "enemy",
          targetCount: 1,
          noTemplate: true,
          rangeType: "ft",
          rangeValue: 60 * range,
          ...TirelessLeader.freeD4s(),
        },
      },
      {
        init: { name: "Urgent Orders (d4s)", type: _Warlord.ACTIVITY_TYPES.HEAL, id: "healTireLeaUO001" },
        build: {
          generateConsumption: false,
          generateHealing: true,
          healingPart: _Warlord.basicDamagePart({ customFormula: `(@scaling)d4${charisma}`, types: ["temphp"] }),
        },
        overrides: {
          activationType: "bonus",
          targetType: "ally",
          targetCount: 1,
          noTemplate: true,
          rangeType: "ft",
          rangeValue: 60 * range,
          ...TirelessLeader.freeD4s(),
        },
      },
      {
        init: { name: "Coordinated Movements (d4s)", type: _Warlord.ACTIVITY_TYPES.HEAL, id: "healTireLeaCM001" },
        build: {
          generateConsumption: false,
          generateHealing: true,
          healingPart: _Warlord.basicDamagePart({ customFormula: `(@scaling)d4${charisma}`, types: ["temphp"] }),
        },
        overrides: {
          activationType: "bonus",
          activationCondition: "Urgent Orders on one more ally per extra d4",
          targetType: "ally",
          targetCount: "@scaling",
          noTemplate: true,
          rangeType: "ft",
          rangeValue: 60 * range,
          ...TirelessLeader.freeD4s(),
        },
      },
      {
        init: { name: "Helpful Word (no die)", type: _Warlord.ACTIVITY_TYPES.UTILITY, id: "utilTireLeaHW001" },
        build: { generateConsumption: false },
        overrides: {
          activationType: "bonus",
          targetType: "ally",
          targetCount: 1,
          noTemplate: true,
          rangeType: "ft",
          rangeValue: 30 * range,
          noConsumeTargets: true,
          ...(charisma
            ? { data: { roll: activityRoll({ formula: "@abilities.cha.mod", name: "Attack Roll Bonus" }) } }
            : {}),
        },
      },
      {
        init: { name: "Prepare for Battle (d4s)", type: _Warlord.ACTIVITY_TYPES.HEAL, id: "healTireLeaPB001" },
        build: {
          generateConsumption: false,
          generateHealing: true,
          healingPart: _Warlord.basicDamagePart({ customFormula: "(@scaling)d4", types: ["temphp"] }),
        },
        overrides: {
          activationType: "minute",
          activationValue: 1,
          targetType: "creature",
          targetCount: 5,
          targetChoice: true,
          noTemplate: true,
          rangeType: "spec",
          ...TirelessLeader.freeD4s(),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    if (this.isAction) return [];
    return [
      {
        name: "Rallying Mark",
        activityMatch: "Rallying Mark (d4s)",
        options: {
          transfer: false,
          expiry: "sourceStart",
          description: "The next ally to roll damage against this creature before the start of the warlord's next turn adds the dice to the damage and regains Hit Points equal to the dice rolled.",
        },
      },
    ];
  }

}
