import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Obojima Potion Brewer, the "Lucky Brew" DDB action: percentile dice when brewing, making two
 * potions on a roll equal to or lower than your level. DDB's dice parse adds an ability modifier
 * the feat does not.
 */
export default class LuckyBrew extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationCondition: "When you brew a potion",
      data: {
        roll: {
          prompt: false,
          visible: true,
          formula: "1d100",
          name: "Two potions if equal to or lower than your level",
        },
      },
    };
  }

}
