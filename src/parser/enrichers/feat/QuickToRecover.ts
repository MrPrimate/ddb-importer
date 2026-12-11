import DDBEnricherData from "../data/DDBEnricherData";
import { activityActivation, activityConsumption, hitDiceTarget, itemUsesTarget } from "../data/ActivityShapes";

/** Iron Gut: once per short or long rest, a Bonus Action spends a Hit Point Die to heal its roll plus your Constitution modifier. */
export default class QuickToRecover extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.NONE;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return ["Smallest", "Largest"].map((size) => ({
      init: {
        name: `Healing - ${size} Hit Die`,
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
      },
      build: {
        generateConsumption: true,
        generateTarget: false,
        targetSelf: true,
        generateRange: false,
        generateActivation: true,
        generateHealing: true,
        activationOverride: activityActivation({ type: "bonus" }),
        healingPart: DDBEnricherData.basicDamagePart({
          customFormula: `@consumed.hd + @abilities.con.mod`,
          types: ["healing"],
        }),
        consumptionOverride: activityConsumption({ targets: [itemUsesTarget(), hitDiceTarget(size.toLowerCase())] }),
      },
    }));
  }

}
