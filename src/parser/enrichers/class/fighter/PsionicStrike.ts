import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class PsionicStrike extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Psionic Strike",
      activationType: "special",
      type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
      targetType: "creature",
      addItemConsume: true,
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Psi Warrior")}.die.die + @abilities.int.mod`,
              types: ["psychic"],
            }),
          ],
        }),
        range: rangePatch({ units: "ft", value: "30" }),
      },
    };
  }

}
