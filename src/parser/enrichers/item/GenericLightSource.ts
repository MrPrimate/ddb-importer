import DDBEnricherData from "../data/DDBEnricherData";

export default class GenericLightSource extends DDBEnricherData {

  // the light is the user's own: with DDB's one-creature target, the card can leave the effect off for a player
  override get activity(): IDDBActivityData {
    return {
      name: "Light",
      noTemplate: true,
      targetType: "self",
      rangeSelf: true,
    };
  }

}
