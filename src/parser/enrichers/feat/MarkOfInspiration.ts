import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Greater Aberrant Mark's Mark of Inspiration, DDB's action on the feat. As the official item, it
 * is a Force damage activity per Hit Die size (largest, smallest) spending one of the feat's uses
 * and one Hit Point Die, scaling to two ("one or two of your unexpended Hit Point Dice"); the
 * damage is the dice actually spent. The Temporary Hit Points (the same roll plus your
 * Constitution modifier) are a free self heal whose roll you add as a situational bonus, since
 * dnd5e cannot pass the damage roll to it.
 */
export default class MarkOfInspiration extends DDBEnricherData {

  static CONDITION = "When you cast a cantrip";

  static TARGET: I5eActivityTarget = { affects: { count: "1", type: "creature", choice: false, special: "Not you" } };

  static get damageParts(): I5eDamagePart[] {
    return [DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd", types: ["force"] })];
  }

  /** One of the feat's uses and one Hit Die of the given size, scaling to a second die. */
  static consumption(target: string): I5eActivityConsumption {
    return {
      spellSlot: false,
      scaling: { allowed: true, max: "2" },
      targets: [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
        { type: "hitDice", target, value: "1", scaling: { mode: "amount", formula: "1" } },
      ],
    } as I5eActivityConsumption;
  }

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Mark of Inspiration (Largest Hit Die)",
      activationType: "special",
      activationCondition: MarkOfInspiration.CONDITION,
      targetType: "creature",
      noTemplate: true,
      data: {
        range: rangePatch({ units: "ft", value: "30" }),
        target: MarkOfInspiration.TARGET,
        damage: { parts: MarkOfInspiration.damageParts },
        consumption: MarkOfInspiration.consumption("largest"),
      },
    };
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Mark of Inspiration (Smallest Hit Die)", type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE },
        build: {
          generateDamage: true,
          generateActivation: true,
          generateRange: true,
          generateTarget: true,
          generateConsumption: true,
          activationOverride: { type: "special", value: null, condition: MarkOfInspiration.CONDITION },
          rangeOverride: rangePatch({ units: "ft", value: "30" }),
          targetOverride: MarkOfInspiration.TARGET,
          damageParts: MarkOfInspiration.damageParts,
          consumptionOverride: MarkOfInspiration.consumption("smallest"),
        },
        overrides: { noTemplate: true },
      },
      {
        init: { name: "Mark of Inspiration: Temporary Hit Points", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateHealing: true,
          generateActivation: true,
          generateRange: true,
          generateTarget: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "After the Mark of Inspiration roll: add the number rolled as a situational bonus",
          },
          rangeOverride: rangePatch({ units: "self" }),
          targetOverride: targetPatch({ type: "self" }),
          healingPart: DDBEnricherData.basicDamagePart({ customFormula: "@abilities.con.mod", types: ["temphp"] }),
        },
        overrides: { noConsumeTargets: true },
      },
    ];
  }

}
