import DDBEnricherData from "../../data/DDBEnricherData";
import UnarmedStrikeAttack from "./UnarmedStrikeAttack";
import { damagePatch } from "../../data/ActivityShapes";

export default class MoxieFueledUnarmedStrikes extends UnarmedStrikeAttack {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: "@scale.pugilist.fisticuffs + @abilities.str.mod",
              types: ["bludgeoning"],
            }),
          ],
        }),
      },
    };
  }

}
