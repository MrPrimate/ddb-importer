import DDBEnricherData from "../data/DDBEnricherData";
import { actionActivation, durationPatch } from "../data/ActivityShapes";

/**
 * Cast is DDB's cone save (3d6 Force, half on a success, scaling as DDB has it). As a Magic action on
 * later turns of the spell the caster unleashes another burst, the slot-free Fel Burst.
 */
export default class EyeBeam extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: { sort: 1 },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Fel Burst",
          noSpellslot: true,
          noConsumeTargets: true,
          data: {
            sort: 2,
            activation: actionActivation("Magic action on a later turn of the spell"),
            duration: durationPatch({ units: "inst", concentration: false, override: true }),
          },
        },
      },
    ];
  }

}
