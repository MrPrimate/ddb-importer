import DDBEnricherData from "../data/DDBEnricherData";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Glowstone Helmet (Book of Ebon Tides): an action casts the one cantrip tied to the helmet (often
 * dancing lights, light, mending or produce flame), which varies from helmet to helmet, so it stays a
 * utility naming the choices. Worn with a frostglow weapon or find the path, you sense the nearest ley
 * line, shadow road or radiant well.
 */
export default class GlowstoneHelmet extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Cast the Helmet's Cantrip",
      activationType: "action",
      activationCondition: "Cast the helmet's own cantrip (often dancing lights, light, mending, or produce flame)",
      overrideActivation: true,
      data: {
        duration: specialDuration("As the cantrip"),
      },
    };
  }

}
