import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, rangePatch, targetPatch } from "../data/ActivityShapes";

/**
 * Prismatic Spray: the indigo and violet rays call for follow-up saves at the end of the target's turns; the parser already applies the Restrained and Blinded riders.
 */
export default class PrismaticSpray extends DDBEnricherData {

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Indigo Save (Con)",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: false,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "At the end of each of the Restrained target's turns; three successes end it, three failures petrify",
          },
          saveOverride: activitySave({
            ability: ["con"],
            calculation: "spellcasting",
          }),
          rangeOverride: rangePatch({ units: "any" }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
          }),
        },
      },
      {
        init: {
          name: "Violet Save (Wis)",
          type: DDBEnricherData.ACTIVITY_TYPES.SAVE,
        },
        build: {
          generateSave: true,
          generateDamage: false,
          generateActivation: true,
          generateTarget: true,
          generateRange: true,
          generateConsumption: false,
          noSpellslot: true,
          noeffect: true,
          activationOverride: {
            type: "special",
            value: null,
            condition: "At the end of the Blinded target's next turn; failure sends it to another plane",
          },
          saveOverride: activitySave({
            ability: ["wis"],
            calculation: "spellcasting",
          }),
          rangeOverride: rangePatch({ units: "any" }),
          targetOverride: targetPatch({
            type: "creature",
            count: "1",
            choice: false,
            special: "",
          }),
        },
      },
    ];
  }

}
