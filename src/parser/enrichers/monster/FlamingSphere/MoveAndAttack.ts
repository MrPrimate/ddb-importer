import DDBEnricherData from "../../data/DDBEnricherData";
import { activitySave, damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class MoveAndAttack extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      activationType: "bonus",
      data: {
        range: rangePatch({ units: "ft", value: "5" }),
        save: activitySave({
          ability: ["dex"],
          calculation: "spellcasting",
        }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              bonus: "",
              types: ["fire"],
            }),
          ],
        }),
      },
    };
  }

}
