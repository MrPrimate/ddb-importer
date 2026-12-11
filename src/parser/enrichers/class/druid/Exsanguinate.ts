import DDBEnricherData from "../../data/DDBEnricherData";
import { consumptionPatch, hitDiceTarget, itemUsesTarget, rangePatch } from "../../data/ActivityShapes";

/**
 * Circle of Blood: once per long rest, alongside Blood Boon, regain spent Hit Dice equal to half your
 * Druid level and give Temporary Hit Points equal to twice it to up to your Wisdom modifier creatures
 * within 60 feet. The Hit Dice come back through a negative hit dice cost.
 */
export default class Exsanguinate extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      targetCount: "max(1, @abilities.wis.mod)",
      targetChoice: true,
      activationType: "special",
      activationCondition: "You use your Blood Boon",
      data: {
        range: rangePatch({ units: "ft", value: "60", override: true }),
        consumption: consumptionPatch({
          targets: [
            itemUsesTarget(),
            hitDiceTarget("largest", `-floor(@classes.${this.classIdentifier("Druid")}.levels / 2)`),
          ],
          scaling: false,
        }),
        healing: DDBEnricherData.basicDamagePart({ customFormula: `2 * @classes.${this.classIdentifier("Druid")}.levels`, types: ["temphp"] }),
      },
    };
  }

}
