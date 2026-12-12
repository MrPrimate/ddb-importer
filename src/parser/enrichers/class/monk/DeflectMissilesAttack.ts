import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class DeflectMissilesAttack extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      targetType: "creature",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              customFormula: `@scale.${this.classIdentifier("Monk")}.die.die + @abilities.dex.mod`,
              types: DDBEnricherData.allDamageTypes(),
            }),
          ],
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      midiManualReaction: true,
    };
  }
}
