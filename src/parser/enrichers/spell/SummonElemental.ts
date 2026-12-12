import DDBEnricherData from "../data/DDBEnricherData";
import { summonBonuses } from "../data/ActivityShapes";

export default class SummonElemental extends DDBEnricherData {

  // get type() {
  //   return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  // }

  // get summonsFunction() {
  //   return DDBImporter.lib.DDBSummonsInterface.getConjureConstructs2024;
  // }

  // get generateSummons() {
  //   return true;
  // }

  // get addAutoAdditionalActivities() {
  //   return false;
  // }

  override get activity(): IDDBActivityData {
    return {
      data: {
        bonuses: summonBonuses({ attackDamage: "@item.level" }),
      },
    };
  }

}
