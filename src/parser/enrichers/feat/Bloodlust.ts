import DDBEnricherData from "../data/DDBEnricherData";
import Generic from "./Generic";
import { rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Astarion's Book of Hungers Bloodlust. Sanguine Feast is DDB's action, routed here by name: it
 * spends one of the feat's Proficiency Bonus uses and a Hit Point Die to heal the die rolled plus
 * your Constitution modifier, offered for the largest and the smallest Hit Die as Aberrant Surge
 * is (`@consumed.hd` is the die actually spent). Treating a 1 or 2 on a Hit Point Die as a 3 is
 * description only. Extends Generic so DDB's action-matched activities still build on the feat.
 */
export default class Bloodlust extends Generic {

  static SANGUINE_FEAST = "Sanguine Feast";

  static CONDITION = "Once per turn, you hit a Bloodied creature that isn't a Construct or Undead with an attack roll";

  static consumption(target: string): I5eActivityConsumption {
    return {
      spellSlot: false,
      scaling: { allowed: false, max: "" },
      targets: [
        { type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } },
        { type: "hitDice", target, value: "1", scaling: { mode: "", formula: "" } },
      ],
    } as I5eActivityConsumption;
  }

  static get healing(): I5eDamagePart {
    return DDBEnricherData.basicDamagePart({ customFormula: "@consumed.hd + @abilities.con.mod", types: ["healing"] });
  }

  get isFeast(): boolean {
    return this.name === Bloodlust.SANGUINE_FEAST;
  }

  override get type(): IDDBActivityType | null {
    return this.isFeast ? DDBEnricherData.ACTIVITY_TYPES.HEAL : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.isFeast) return null;
    return {
      name: "Sanguine Feast (Largest Hit Die)",
      activationType: "special",
      activationCondition: Bloodlust.CONDITION,
      targetType: "self",
      rangeSelf: true,
      data: {
        healing: Bloodlust.healing,
        consumption: Bloodlust.consumption("largest"),
      },
    };
  }

  override get addToDefaultAdditionalActivities(): boolean {
    return this.isFeast;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isFeast) return [];
    return [
      {
        init: { name: "Sanguine Feast (Smallest Hit Die)", type: DDBEnricherData.ACTIVITY_TYPES.HEAL },
        build: {
          generateHealing: true,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: true,
          activationOverride: { type: "special", value: null, condition: Bloodlust.CONDITION },
          targetOverride: targetPatch({ type: "self" }),
          rangeOverride: rangePatch({ units: "self" }),
          healingPart: Bloodlust.healing,
          consumptionOverride: Bloodlust.consumption("smallest"),
        },
      },
    ];
  }

}
