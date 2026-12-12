import DDBEnricherData from "../../data/DDBEnricherData";
import { weaponRestrictions } from "../../data/ActivityShapes";

export default class FangsOfTheFireSnake extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Enchant Weapon",
      id: "ddbFireDamage123",
      data: {
        restrictions: weaponRestrictions(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Extra Fire Damage",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        build: {
          generateDamage: true,
          generateConsumption: true,
          generateTarget: true,
          damageParts: [
            DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 12,
              types: ["fire"],
            }),
          ],
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        type: "enchant",
        activityMatch: "Enchant Weapon",
        name: `Fangs of the Fire Snake`,
        options: {
          expiry: "sourceEnd",
          description: `This weapon is infused with elemental energy.`,
        },
        data: {
          flags: {
            ddbimporter: {
              activityRiders: ["ddbFireDamage123"],
            },
          },
        },
        changes: [
          DDBEnricherData.ChangeHelper.addChange("10", 20, "system.range.reach"),
          DDBEnricherData.ChangeHelper.addChange("fire", 20, "system.damage.base.types"),
        ],
      },
    ];
  }

}
