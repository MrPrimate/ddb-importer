import DDBEnricherData from "../../data/DDBEnricherData";
import { attackPatch, damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class VestigeStrikeMelee extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Vestige's Strike (Melee)",
      targetType: "creature",
      data: {
        attack: attackPatch({ ability: "spellcasting", type: "melee", classification: "spell" }),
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
        range: rangePatch({ units: "ft", value: "5" }),
      },
    };
  }

}
