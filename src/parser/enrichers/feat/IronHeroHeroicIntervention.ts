import DDBEnricherData from "../data/DDBEnricherData";
import { rangePatch } from "../data/ActivityShapes";

/**
 * Valda's Spire Iron Hero, the "Iron Hero: Heroic Intervention" DDB action: a reaction that
 * prevents an enemy's Legendary Action, proficiency bonus uses per Long Rest (DDB's limited use).
 */
export default class IronHeroHeroicIntervention extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      activationType: "reaction",
      activationCondition: "An enemy you can see takes a Legendary Action",
      targetType: "enemy",
      targetCount: 1,
      data: {
        range: rangePatch({ units: "spec", special: "An enemy you can see", override: true }),
      },
    };
  }

}
