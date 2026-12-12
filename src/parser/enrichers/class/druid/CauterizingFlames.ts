import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch, reactionActivation } from "../../data/ActivityShapes";

export default class CauterizingFlames extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Bonus Healing",
      activationType: "reaction",
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: 2,
          denomination: 10,
          bonus: "@abilities.wis.mod",
          types: ["healing"],
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Bonus Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          // either way the flame is extinguished, which spends one of the feature's uses
          generateConsumption: true,
          generateTarget: true,
          generateRange: false,
          generateActivation: true,
          generateDamage: true,
          activationOverride: reactionActivation(),
        },
        overrides: {
          addItemConsume: true,
          data: {
            damage: damagePatch({
              parts: [
                DDBEnricherData.basicDamagePart({
                  number: 2,
                  denomination: 10,
                  bonus: "@abilities.wis.mod",
                  types: ["fire"],
                }),
              ],
            }),
          },
        },
      },
    ];
  }

}

