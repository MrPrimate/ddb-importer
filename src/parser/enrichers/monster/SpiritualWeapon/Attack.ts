// import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class Attack extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "bonus",
      noTemplate: true,
      data: {
        range: rangePatch({ units: "ft", value: "5" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: this.is2014
                ? "(@flags.dnd5e.summon.level - 1)d8 + @flags.dnd5e.summon.mod"
                : "(@flags.dnd5e.summon.level - 1)d8 + @flags.dnd5e.summon.mod",
              types: ["force"],
            }),
          ],
        }),
      },
    };
  }

}
