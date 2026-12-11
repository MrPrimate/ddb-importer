import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class GraveTouched extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [4, 6, 8, 10, 12]
      .map((die) => {
        return {
          init: {
            name: `Damage (d${die})`,
            type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          },
          build: {
            generateDamage: true,
            generateHealing: false,
            generateRange: false,
            damageParts: [
              DDBEnricherData.basicDamagePart({
                number: 1,
                denomination: die,
                type: "necrotic",
              }),
            ],
          },
          overrides: {
            addItemConsume: true,
          },
        } as IDDBAdditionalActivity;
      });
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
