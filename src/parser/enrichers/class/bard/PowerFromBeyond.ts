import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses, rangePatch } from "../../data/ActivityShapes";

export default class PowerFromBeyond extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.HEAL;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Power from Beyond: Healing Bonus",
      noConsumeTargets: true,
      addItemConsume: true,
      data: {
        healing: DDBEnricherData.basicDamagePart({
          number: 1,
          denomination: 6,
          type: "healing",
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Power from Beyond: Damage Bonus",
          type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
        },
        overrides: {
          addItemConsume: true,
          targetType: "creature",
          data: {
            range: rangePatch({ units: "spec" }),
            damage: DDBEnricherData.basicDamagePart({
              number: 1,
              denomination: 6,
              type: "force",
            }),
          },
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        period: "turnStart",
      }),
    };
  }

}
