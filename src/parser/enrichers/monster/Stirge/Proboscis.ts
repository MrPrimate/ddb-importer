// import { utils } from "../../../../lib/_module";
import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class Proboscis extends DDBEnricherData {
  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      targetType: "creature",
      noTemplate: true,
      data: {
        damage: damagePatch({
          includeBase: false,
          parts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              bonus: "@mod",
              types: ["piercing"],
            }),
          ],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Attached Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateTarget: true,
        },
        overrides: {
          targetType: "creature",
          activationType: "turnStart",
          activationCondition: "Start of the Stirge's turn",
          noTemplate: true,
          data: {
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 2,
                  denomination: 4,
                  types: ["necrotic"],
                }),
              ],
            }),
          },
        },
      },
    ];
  }

}
