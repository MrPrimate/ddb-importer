import DDBEnricherData from "../../data/DDBEnricherData";
import { weaponRestrictions } from "../../data/ActivityShapes";

export default class SharpenTheBlade extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return {
      addItemConsume: true,
      itemConsumeValue: "1",
      addScalingMode: "amount",
      addConsumptionScalingMax: "3",
      data: {
        restrictions: weaponRestrictions(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    return [
      { bonus: "1", min: null, max: 3 },
      { bonus: "2", min: 4, max: 5 },
      { bonus: "3", min: 6, max: null },
    ].map((data) => {
      return {
        type: "enchant",
        name: `Sharpen the Blade +${data.bonus}`,
        magicalBonus: {
          makeMagical: true,
          bonus: data.bonus,
          nameAddition: `+${data.bonus}`,
        },
        options: {
          durationSeconds: 60,
          description: `This weapon has become a +${data.bonus} magic weapon, granting a bonus to attack and damage rolls.`,
        },
      };
    });
  }

}
