import DDBEnricherData from "../../data/DDBEnricherData";
import { damagePatch } from "../../data/ActivityShapes";

export default class SuperiorHuntersPrey extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    const hasFoeSlayer = this.is2024 && this.hasClassFeature({ featureName: "Foe Slayer", className: "Ranger" });
    const denomination = hasFoeSlayer
      ? 10
      : 6;

    return {
      targetType: "creature",
      noTemplate: true,
      data: {
        damage: damagePatch({
          parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination, types: ["force"] })],
        }),
      },
    };
  }

}
