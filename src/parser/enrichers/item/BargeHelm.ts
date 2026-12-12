import DDBEnricherData from "../data/DDBEnricherData";
import { damagePatch, instantDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Barge Helm (The Griffon's Saddlebag: Book One): moving at least 20 feet straight toward a target
 * immediately before shoving it deals it 1d6 bludgeoning damage (Barrel Into).
 */
export default class BargeHelm extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Barrel Into",
      activationType: "special",
      activationCondition: "You move at least 20 feet in a straight line toward a target immediately before successfully shoving it",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        // the shove may already have pushed it out of reach
        range: specialRange("The creature you just shoved"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "The creature you shoved",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
        damage: damagePatch({ parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, type: "bludgeoning" })] }),
      },
    };
  }

}
