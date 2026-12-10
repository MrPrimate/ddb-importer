import DDBEnricherData from "../data/DDBEnricherData";
import { INSTANT_DURATION, METAMAGIC_CONDITION } from "./_PlanarShard";
import { feetRange } from "../data/ActivityShapes";

/**
 * Astral Shard (Tasha's Cauldron of Everything): after casting a spell with a Metamagic option you
 * can teleport to an unoccupied space you can see within 30 feet. The parser read the 30 feet as a
 * radius around you.
 */
export default class AstralShard extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get activity(): IDDBActivityData {
    return {
      type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
      name: "Astral Step",
      activationType: "special",
      activationCondition: `${METAMAGIC_CONDITION}: immediately after casting it, teleport to an unoccupied space you can see`,
      noConsumeTargets: true,
      targetType: "self",
      noTemplate: true,
      data: {
        range: feetRange("30"),
        duration: INSTANT_DURATION,
      },
    };
  }

}
