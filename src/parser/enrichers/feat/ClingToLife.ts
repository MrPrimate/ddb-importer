import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Crooked Moon Death Defier, the "Cling to Life" DDB action. DDB's action carries a bare 1d20, which
 * imports as a roll that is not a death save; the bonus itself is the DeathDefier transfer effect,
 * so the activity stays as the passive reminder without the roll.
 */
export default class ClingToLife extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "special",
      activationCondition: "You make a Death Saving Throw",
      data: {
        roll: {
          formula: "",
          name: "",
          prompt: false,
          visible: false,
        },
      },
    };
  }

}
