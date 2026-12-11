import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, rangePatch, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

export default class ThunderStep extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      data: {
        range: rangePatch({ units: "self", value: "", override: true }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ contiguous: false, type: "radius", size: "10", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Teleport",
          type: DDBEnricherData.ACTIVITY_TYPES.TELEPORT,
        },
        build: {
          noSpellslot: true,
          generateAttack: false,
          generateConsumption: true,
          generateDamage: false,
          generateDuration: true,
          generateSave: false,
          generateTarget: true,
          activationOverride: specialActivation("As part of casting Thunder Step"),
          targetOverride: targetPatch({
            type: "willing",
            count: "2",
            special: "Control the caster and, optionally, one willing creature within 5 feet of the caster.",
            prompt: false,
          }),
          durationOverride: durationPatch({ units: "inst", concentration: false }),
        },
        overrides: {
          noConsumeTargets: true,
          noSpellslot: true,
        },
      },
    ];
  }

}
