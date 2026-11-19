import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Cthulhu by Torchlight I Fought, I Lived, the "Indomitable Heart" DDB action: a d20 at the start
 * of your turn while Frightened, ending the condition on 10 or higher. It only applies while
 * Frightened, so it is not a turn-start activation.
 */
export default class IndomitableHeart extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "Start of your turn while you have the Frightened condition; on 10 or higher it ends",
      data: {
        roll: {
          formula: "1d20",
          name: "Shake Off Frightened (10+)",
          prompt: false,
          visible: true,
        },
      },
    };
  }

}
