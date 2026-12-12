import DDBEnricherData from "../data/DDBEnricherData";
import { targetPatch, templatePatch } from "../data/ActivityShapes";

/** The cantrip's tier for any caster: 1 at character level 5, 2 at 11 and 3 at 17. */
const TIER = "@scaling.increase";

/**
 * A cylinder of smoke centred on the caster, heavily obscured, until the start of their next turn.
 * DDB's 5-foot radius is the diameter. The maximum diameter and height grow at character levels 5,
 * 11 and 17 (5 by 10 feet, then 15, 25 and 40 feet both): radius `2.5 + 5t + 2.5 floor(t / 3)` and
 * height `10 + 5t + 5 floor(t / 2) + 10 floor(t / 3)` for tier t give those steps. The caster picks
 * smaller sizes, and whether the cloud stays or moves with them.
 */
export default class Smokescreen extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        target: targetPatch({
          override: true,
          template: templatePatch({
            type: "cylinder",
            size: `2.5 + 5 * ${TIER} + 2.5 * floor(${TIER} / 3)`,
            height: `10 + 5 * ${TIER} + 5 * floor(${TIER} / 2) + 10 * floor(${TIER} / 3)`,
            units: "ft",
          }),
        }),
      },
    };
  }

}
