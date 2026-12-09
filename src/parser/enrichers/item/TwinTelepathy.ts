import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Twin Telepathy (Obojima: Tales from the Tall Grass): shared with another creature, each drinking
 * half, it lets the two communicate telepathically across any distance for 24 hours. Share targets
 * you and that creature with DDB's telepathy effect, in place of the parse's one touched creature.
 */
export default class TwinTelepathy extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Share",
      activationCondition: "You and one other creature each drink half the potion",
      targetType: "creature",
      targetCount: "2",
      overrideTarget: true,
      noTemplate: true,
    };
  }

}
