import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cthulhu by Torchlight I Pierced the Illusion, the "Clear Senses" DDB action: a d20 at the start
 * of your turn while Charmed, ending the condition on 10 or higher. DDB's action carries no roll.
 */
export default class ClearSenses extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Start of your turn while you have the Charmed condition; on 10 or higher it ends",
      data: {
        roll: {
          formula: "1d20",
          name: "Shake Off Charmed (10+)",
          prompt: false,
          visible: true,
        },
      },
    };
  }

}
