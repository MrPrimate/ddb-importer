import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Bloodaxe (Explorer's Guide to Wildemount): +2 (DDB's modifiers) and an extra 1d6 necrotic damage to
 * creatures that aren't constructs or undead, on the parser's restricted attack, which keeps the axe's
 * own damage ("deals an extra"). Reducing such a creature to 0 hit points with it gives 10 temporary
 * hit points.
 */
export default class Bloodaxe extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      additionalDamageIncludeBase: true,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Bloodthirst", DDBEnricherData.ACTIVITY_TYPES.HEAL, {
        data: {
          healing: DDBEnricherData.basicDamagePart({ bonus: "10", type: "temphp" }),
          duration: instantDuration(),
        },
      }, {
        activationOverride: {
          type: "special",
          value: null,
          condition: "When you reduce a creature that isn't a construct or undead to 0 hit points with an attack using the axe",
        },
      }),
    ];
  }

}
