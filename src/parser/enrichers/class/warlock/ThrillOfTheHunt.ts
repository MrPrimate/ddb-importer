import DDBEnricherData from "../../data/DDBEnricherData";
import { limitedUses } from "../../data/ActivityShapes";

export default class ThrillOfTheHunt extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Damage bonus",
      noeffect: true,
      activationType: "special",
      activationCondition: "1/turn. Damage someone with your bite attack",
      removeDamageParts: true,
      damageParts: [
        DDBEnricherData.basicDamagePart({
          bonus: `@scale.${this.subclassIdentifier("The Predator")}.thrill-of-the-hunt`,
          types: ["necrotic"],
        }),
      ],
    };
  }

  override get override(): IDDBOverrideData {
    return {
      uses: limitedUses({
        max: "1",
        spent: null,
        period: "sr",
      }),
      retainOriginalConsumption: true,
      retainUseSpent: true,
    };
  }

}
