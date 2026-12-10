import DDBEnricherData from "../../data/DDBEnricherData";
import { rangePatch } from "../../data/ActivityShapes";

export default class ElementalRebuke extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      targetType: "creature",
      data: {
        damage: {
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 10,
              bonus: "@abilities.cha.mod",
              types: ["acid", "cold", "lightning", "thunder"],
            }),
          ],
          onSave: "half",
        },
        range: rangePatch({ units: "spec" }),
      },
    };
  }

}
