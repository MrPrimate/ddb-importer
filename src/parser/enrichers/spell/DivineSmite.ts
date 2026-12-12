import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch } from "../data/ActivityShapes";

export default class DivineSmite extends DDBEnricherData {
  override get activity(): IDDBActivityData {
    return {
      midiUseCondition: `!["fiend", "undead"].includes(raceOrType)`,
      data: {
        damage: damagePatch({
          critical: true,
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 2,
              denomination: 8,
              types: ["radiant"],
              scalingMode: "whole",
              scalingNumber: 1,
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "vs Fiends or Undead",
          midiUseCondition: `["fiend", "undead"].includes(raceOrType)`,
          data: {
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 3,
                  denomination: 8,
                  types: ["radiant"],
                  scalingMode: "whole",
                  scalingNumber: 1,
                }),
              ],
            }),
          },
        },
      },
    ];
  }
}
