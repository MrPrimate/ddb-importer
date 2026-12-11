import DDBEnricherData from "../../data/DDBEnricherData";
import { selfRange, targetPatch, templatePatch } from "../../data/ActivityShapes";

/**
 * The paladin's Aura of Protection becomes difficult terrain for other creatures. The paladin
 * names who is spared, which a region cannot ask, so it hinders enemies; terrain is ignored by
 * disposition and the paladin's own token is friendly to itself. The push on a hit is DDB's own
 * action and is kept beside this.
 */
export default class AuraOfTheRiver extends DDBEnricherData {

  override get type(): IDDBActivityType | null {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Place Aura",
      targetType: "enemy",
      activationType: "special",
      noConsumeTargets: true,
      data: {
        target: targetPatch({
          type: "enemy",
          template: templatePatch({ contiguous: false, type: "radius", size: `@scale.${this.classIdentifier("Paladin")}.aura-of-protection`, units: "ft" }),
          override: true,
        }),
        range: selfRange(),
        behaviors: [
          DDBEnricherData.BehaviorHelper.difficultTerrain({ types: ["liquid"] }),
        ],
      },
    };
  }

  override get useDefaultAdditionalActivities(): boolean {
    return true;
  }

}
