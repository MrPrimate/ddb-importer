import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

export default class GlyphOfWarding extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: this.is2014 ? "Explosive Runes" : "Explosive Rune",
      data: {
        damage: damagePatch({
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 5,
              denomination: 8,
              types: ["acid", "cold", "fire", "lightning", "thunder"],
              scalingFormula: "1",
              scalingMode: "whole",
            }),
          ],
        }),
      },
    };
  }

  // a spell glyph stores another spell instead of rolling the explosive damage
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: { name: "Spell Glyph", type: DDBEnricherData.ACTIVITY_TYPES.UTILITY },
        build: {
          generateActivation: true,
          generateConsumption: true,
          generateDuration: true,
          generateRange: true,
        },
      },
    ];
  }

}
