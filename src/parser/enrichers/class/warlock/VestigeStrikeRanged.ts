import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class VestigeStrikeRanged extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Vestige's Strike (Ranged)",
      targetType: "creature",
      data: {
        attack: attackPatch({ ability: "spellcasting", type: "ranged", classification: "spell" }),
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              bonus: "3 + @abilities.cha.mod",
              types: ["radiant", "fire", "necrotic"],
            }),
          ],
        }),
        range: rangePatch({ units: "ft", value: "60" }),
      },
    };
  }

}
