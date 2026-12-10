import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch } from "../data/ActivityShapes";

/**
 * Obojima Tellu and Scale's Master Cut, the "Master Cut: One Handed" DDB action: wielding a
 * versatile weapon in one hand, once before the start of your next turn a creature within reach
 * that misses you with a melee attack takes twice your proficiency bonus in your weapon's damage.
 * The damage type follows the weapon, so the roll offers the three weapon types.
 */
export default class MasterCutOneHanded extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.DAMAGE;
  }

  override get activity(): IDDBActivityData {
    return {
      // the id DDB's matching action gave the activity before this enricher, kept for re-imports
      id: "utilityMaCOHfNe0",
      name: "Master Cut: One Handed",
      activationType: "special",
      activationCondition: "Once before the start of your next turn, when a creature within your reach misses you with a melee attack",
      targetType: "creature",
      targetCount: 1,
      damageParts: [
        DDBEnricherData.basicDamagePart({ bonus: "2 * @prof", types: ["bludgeoning", "piercing", "slashing"] }),
      ],
      data: {
        duration: durationPatch({ units: "inst", override: true }),
      },
    };
  }

}
