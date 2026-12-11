import DDBEnricherData from "../data/DDBEnricherData";
import { durationPatch, savePatch } from "../data/ActivityShapes";

export default class HeatMetal extends DDBEnricherData {
  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        duplicate: true,
        overrides: {
          name: "Bonus Action Damage",
          activationType: "bonus",
          noSpellslot: true,
          noConsumeTargets: true,
          data: {
            duration: durationPatch({ units: "inst", concentration: false, override: true }),
            type: DDBEnricherData.ACTIVITY_TYPES.DAMAGE,
          },
        },
      },
      {
        init: {
          name: "Save vs Drop",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateDuration: true,
          durationOverride: durationPatch({ units: "inst", concentration: false }),
          generateDamage: false,
          generateSave: true,
          noSpellslot: true,
          saveOverride: savePatch({
            ability: ["con"],
            calculation: "spellcasting",
          }),
        },
      },
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Heat Metal: It's getting real hot",
        // disadvantage until the start of the caster's next turn, whichever activity applied it
        options: { expiry: "sourceStart" },
      },
    ];
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

}
